import type { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { createEventService, 
         getAllEventsService,
         getMyEventsService,
         updateEventService,
         deleteEventService,
         cleanupExpiredEventsService
} from "./events.service";

const createEventSchema = z.object({
  type: z.enum([
    "FLOOD",
    "FIRE",
    "EARTHQUAKE",
    "CYCLONE",
    "LANDSLIDE",
    "ACCIDENT",
    "STORM",
    "HEATWAVE",
    "OTHER",
  ]),

  latitude: z.coerce.number().min(-90).max(90),

  longitude: z.coerce.number().min(-180).max(180),

  description: z.string().trim().min(1),

  severity: z.enum([
    "LOW",
    "MEDIUM",
    "HIGH",
    "CRITICAL",
  ]).optional(),
});

export const createEvent = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    // Validate request body
    const validatedData = createEventSchema.parse(req.body);

    // Get authenticated user
    const userId = (req as Request & { userId?: string }).userId;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    // Optional uploaded image
    const file = req.file;

    // Call service
    const event = await createEventService(
      validatedData,
      userId,
      file
    );

    return res.status(201).json({
      success: true,
      message: "Event created successfully",
      data: event,
    });

  } catch (error) {
    next(error);
  }
};

export const getMyEvents = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
      // Get authenticated user
    const userId = (req as Request & { userId?: string }).userId;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const events = await getMyEventsService(userId);

    return res.status(200).json({
      success: true,
      message: "User events retrieved successfully",
      count: events.length,
      data: events,
    });

  } catch (error) {
    next(error);
  }
};

const getEventsSchema = z.object({
  type: z.enum([
    "FLOOD",
    "FIRE",
    "EARTHQUAKE",
    "CYCLONE",
    "LANDSLIDE",
    "ACCIDENT",
    "STORM",
    "HEATWAVE",
    "OTHER",
  ]).optional(),

  severity: z.enum([
    "LOW",
    "MEDIUM",
    "HIGH",
    "CRITICAL",
  ]).optional(),

  page: z.coerce.number().int().positive().default(1),

  limit: z.coerce.number().int().min(1).max(100).default(10),
});

export const getAllEvents = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const filters = getEventsSchema.parse(req.query);

    const result = await getAllEventsService(filters);

    return res.status(200).json({
      success: true,
      message: "Active events retrieved successfully",
      data: result.events,
      pagination: result.pagination,
    });

  } catch (error) {
    next(error);
  }
};

import { getEventByIdService } from "./events.service";

export const getEventById = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { eventId } = req.params;

    if (!eventId || Array.isArray(eventId)) {
      return res.status(400).json({
        success: false,
        message: "Event ID is required",
      });
    }

    const event = await getEventByIdService(eventId);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found or no longer active",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Event retrieved successfully",
      data: event,
    });

  } catch (error) {
    next(error);
  }
};

const updateEventSchema = z.object({
  severity: z.enum([
    "LOW",
    "MEDIUM",
    "HIGH",
    "CRITICAL",
  ]).optional(),

  status: z.enum([
    "ACTIVE",
    "RESOLVED",
    "EXPIRED",
  ]).optional(),
}).refine(
  (data) => data.severity !== undefined || data.status !== undefined,
  {
    message: "At least one field (severity or status) must be provided",
  }
);

export const updateEvent = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { eventId } = req.params;

    if (!eventId || Array.isArray(eventId)) {
      return res.status(400).json({
        success: false,
        message: "Event ID is required",
      });
    }

    // Validate request body
    const validatedData = updateEventSchema.parse(req.body);

    // Update event
    const updatedEvent = await updateEventService(
      eventId,
      validatedData
    );

    if (!updatedEvent) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Event updated successfully",
      data: updatedEvent,
    });

  } catch (error) {
    next(error);
  }
};

 

export const deleteEvent = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { eventId } = req.params;

    if (!eventId || Array.isArray(eventId)) {
      return res.status(400).json({
        success: false,
        message: "Event ID is required",
      });
    }

    const isDeleted = await deleteEventService(eventId);

    if (!isDeleted) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Event deleted successfully",
    });

  } catch (error) {
    next(error);
  }
};

export const cleanupExpiredEvents = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const result = await cleanupExpiredEventsService();

    return res.status(200).json({
      success: true,
      message: "Expired events cleaned up successfully",
      data: result,
    });

  } catch (error) {
    next(error);
  }
};