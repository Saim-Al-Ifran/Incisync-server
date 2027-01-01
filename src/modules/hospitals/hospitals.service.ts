import cloudinary from "../../config/cloudinary";
import {prisma} from "../../lib/prisma";
import { uploadFileToCloudinary } from "../../utils/fileUpload";
 
interface UpdateHospitalInput {
  name?: string;
  address?: string;
  email?: string;
  latitude?: number;
  longitude?: number;
  isActive?: boolean;
  phoneNumbers?: {
    phoneNumber: string;
    label?: string;
  }[];
}

interface UploadedFile {
  fieldname: string;
  originalname: string;
  encoding: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

interface CreateHospitalInput {
  name: string;
  address: string;
  email?: string;
  latitude: number;
  longitude: number;
  phoneNumbers?: {
    phoneNumber: string;
    label?: string;
  }[];
}

export const createHospitalService = async (
  data: CreateHospitalInput,
  image?: UploadedFile
) => {
  let uploadedImage;

  try {
    // Upload image if provided
    if (image) {
      uploadedImage = await uploadFileToCloudinary(image);
    }

    const hospital = await prisma.hospital.create({
      data: {
        name: data.name,
        address: data.address,
        email: data.email || null,
        latitude: data.latitude,
        longitude: data.longitude,
        imageUrl: uploadedImage?.secure_url || null,

        phoneNumbers: {
          create: data.phoneNumbers?.map((phone) => ({
            phoneNumber: phone.phoneNumber,
            label: phone.label,
          })) || [],
        },
      },
      include: {
        phoneNumbers: true,
      },
    });

    return hospital;
  } catch (error) {
    // Remove uploaded image if database operation fails
    if (uploadedImage?.public_id) {
      await cloudinary.uploader.destroy(uploadedImage.public_id);
    }

    throw error;
  }
};

export const updateHospitalService = async (
  id: string,
  data: UpdateHospitalInput,
  image?: UploadedFile
) => {
  // Check whether hospital exists
  const existingHospital = await prisma.hospital.findUnique({
    where: { id },
  });

  if (!existingHospital) {
    const error = new Error("Hospital not found");
    (error as any).statusCode = 404;
    throw error;
  }

  let uploadedImage;

  try {
    // Upload new image if provided
    if (image) {
      uploadedImage = await uploadFileToCloudinary(image);
    }

    const hospital = await prisma.hospital.update({
      where: { id },

      data: {
        ...(data.name !== undefined && { name: data.name }),
        ...(data.address !== undefined && { address: data.address }),
        ...(data.email !== undefined && { email: data.email }),
        ...(data.latitude !== undefined && {
          latitude: data.latitude,
        }),
        ...(data.longitude !== undefined && {
          longitude: data.longitude,
        }),
        ...(data.isActive !== undefined && {
          isActive: data.isActive,
        }),

        ...(uploadedImage && {
          imageUrl: uploadedImage.secure_url,
        }),

        ...(data.phoneNumbers !== undefined && {
          phoneNumbers: {
            deleteMany: {},
            create: data.phoneNumbers.map((phone) => ({
              phoneNumber: phone.phoneNumber,
              label: phone.label,
            })),
          },
        }),
      },

      include: {
        phoneNumbers: true,
      },
    });

    // Remove newly uploaded image if the database update fails
    return hospital;
  } catch (error) {
    if (uploadedImage?.public_id) {
      await cloudinary.uploader.destroy(uploadedImage.public_id);
    }

    throw error;
  }
};

export const getAllHospitalsService = async (
  page: number,
  limit: number
) => {
  const skip = (page - 1) * limit;

  const [hospitals, totalHospitals] = await Promise.all([
    prisma.hospital.findMany({
      where: {
        isActive: true,
      },
      include: {
        phoneNumbers: true,
      },
      orderBy: {
        createdAt: "desc",
      },
      skip,
      take: limit,
    }),

    prisma.hospital.count({
      where: {
        isActive: true,
      },
    }),
  ]);

  return {
    hospitals,
    pagination: {
      currentPage: page,
      limit,
      totalHospitals,
      totalPages: Math.ceil(totalHospitals / limit),
      hasNextPage: page * limit < totalHospitals,
      hasPreviousPage: page > 1,
    },
  };
};

export const deleteHospitalService = async (id: string) => {
  // Check whether hospital exists
  const existingHospital = await prisma.hospital.findUnique({
    where: { id },
  });

  if (!existingHospital) {
    const error = new Error("Hospital not found");
    (error as any).statusCode = 404;
    throw error;
  }

  // Delete hospital
  const deletedHospital = await prisma.hospital.delete({
    where: { id },
  });

  return deletedHospital;
};

export const getHospitalByIdService = async (id: string) => {
  const hospital = await prisma.hospital.findFirst({
    where: {
      id,
      isActive: true,
    },
    include: {
      phoneNumbers: true,
    },
  });

  if (!hospital) {
    const error = new Error("Hospital not found");
    (error as any).statusCode = 404;
    throw error;
  }

  return hospital;
};

const calculateDistance = (
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number => {
  const earthRadius = 6371; // kilometers

  const toRadians = (degree: number) => (degree * Math.PI) / 180;

  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) ** 2;

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return earthRadius * c;
};

export const getNearbyHospitalsService = async (
  latitude: number,
  longitude: number,
  radius: number
) => {
  const hospitals = await prisma.hospital.findMany({
    where: {
      isActive: true,
    },
    include: {
      phoneNumbers: true,
    },
  });

  const nearbyHospitals = hospitals
    .map((hospital) => {
      const distance = calculateDistance(
        latitude,
        longitude,
        hospital.latitude,
        hospital.longitude
      );

      return {
        ...hospital,
        distance: Number(distance.toFixed(2)),
      };
    })
    .filter((hospital) => hospital.distance <= radius)
    .sort((a, b) => a.distance - b.distance);

  return nearbyHospitals;
};