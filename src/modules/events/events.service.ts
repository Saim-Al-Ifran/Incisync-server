import { Prisma } from "../../../generated/prisma/client";
import {prisma} from "../../lib/prisma";
import { uploadFileToCloudinary } from "../../utils/fileUpload";

interface CreateEventInput {
  type: string;
  latitude: number;
  longitude: number;
  description: string;
  severity?: string;
}
interface GetEventsQuery {
  type?: string;
  severity?: string;
  page: number;
  limit: number;
}
interface UpdateEventInput {
  severity?: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  status?: "ACTIVE" | "EXPIRED" | "RESOLVED";
}
const EVENT_TTL_MINUTES = Number(
  process.env.EVENT_TTL_MINUTES ?? 2
);

// Reverse geocoding using Nominatim
const getLocationName = async (
  latitude: number,
  longitude: number
): Promise<string | null> => {
  const params = new URLSearchParams({
    lat: latitude.toString(),
    lon: longitude.toString(),
    format: "jsonv2",
    addressdetails: "1",
  });

  const response = await fetch(
    `https://nominatim.openstreetmap.org/reverse?${params}`,
    {
      headers: {
        "User-Agent": "ResQNet/1.0 (contact: YOUR_EMAIL)",
      },
      signal: AbortSignal.timeout(8000),
    }
  );

  if (!response.ok) {
    throw new Error("Reverse geocoding service unavailable");
  }

  const data = await response.json();

  return data.display_name ?? null;
};

// Create Event
export const createEventService = async (
  data: CreateEventInput,
  userId: string,
  file?: Express.Multer.File
) => {
  // 1. Reverse geocoding
  let locationName: string | null = null;

  try {
    locationName = await getLocationName(
      data.latitude,
      data.longitude
    );
  } catch (error) {
    console.error("Reverse geocoding failed:", error);
  }

  // 2. Upload image if provided
  let imgUrl: string | null = null;
  let cloudinaryPublicId: string | undefined;

  if (file) {
    const uploadResult = await uploadFileToCloudinary(file);

    imgUrl = uploadResult.secure_url;
    cloudinaryPublicId = uploadResult.public_id;
  }

  // 3. Calculate event expiration
  const expiresAt = new Date(
    Date.now() + EVENT_TTL_MINUTES * 60 * 1000
  );

  // 4. Save event in PostgreSQL
  try {
    const event = await prisma.event.create({
      data: {
        type: data.type as Prisma.EventCreateInput["type"],
        latitude: data.latitude,
        longitude: data.longitude,
        locationName,
        description: data.description,
        imgUrl,
        severity: data.severity as Prisma.EventCreateInput["severity"],
        user: {
          connect: {
            id: userId,
          },
        },
        expiresAt,
      },
    });

    return event;
  } catch (error) {
    // Remove uploaded image if database creation fails
    if (cloudinaryPublicId) {
      await import("cloudinary").then(({ v2 }) =>
        v2.uploader.destroy(cloudinaryPublicId)
      ).catch((cleanupError) => {
        console.error("Cloudinary cleanup failed:", cleanupError);
      });
    }

    throw error;
  }
};

export const getMyEventsService = async (userId: string) => {
  const events = await prisma.event.findMany({
    where: {
      userId,
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  return events;
};

export const getAllEventsService = async (
  filters: GetEventsQuery
) => {
  const { type, severity, page, limit } = filters;

  const skip = (page - 1) * limit;

  const where: Prisma.EventWhereInput = {
    status: "ACTIVE",

    ...(type && {
      type: type as Prisma.EventCreateInput["type"],
    }),

    ...(severity && {
      severity: severity as Prisma.EventCreateInput["severity"],
    }),
  };

  const [events, total] = await prisma.$transaction([
    prisma.event.findMany({
      where,
      skip,
      take: limit,
      orderBy: {
        createdAt: "desc",
      },
    }),

    prisma.event.count({
      where,
    }),
  ]);

  return {
    events,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

export const getEventByIdService = async (eventId: string) => {
  console.log(eventId)
  const event = await prisma.event.findFirst({
    where: {
      id: eventId,
      // status: "ACTIVE",
      // expiresAt: {
      //   gt: new Date(),
      // },
    },
  });

  return event;
};
 
export const updateEventService = async (
  eventId: string,
  data: UpdateEventInput
) => {
  // Check whether event exists
  const existingEvent = await prisma.event.findUnique({
    where: {
      id: eventId,
    },
  });

  if (!existingEvent) {
    return null;
  }

  // Update event
  const updatedEvent = await prisma.event.update({
    where: {
      id: eventId,
    },
    data,
  });

  return updatedEvent;
};

export const deleteEventService = async (eventId: string) => {
  const result = await prisma.event.deleteMany({
    where: {
      id: eventId,
    },
  });

  return result.count > 0;
};

export const cleanupExpiredEventsService = async () => {
  const now = new Date();

  const result = await prisma.event.deleteMany({
    where: {
      expiresAt: {
        lte: now,
      },
    },
  });

  return {
    deletedCount: result.count,
    cleanedAt: now,
  };
};