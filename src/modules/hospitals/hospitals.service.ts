import cloudinary from "../../config/cloudinary";
import {prisma} from "../../lib/prisma";
import { uploadFileToCloudinary } from "../../utils/fileUpload";
 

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
