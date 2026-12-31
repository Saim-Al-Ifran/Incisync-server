
import { Request, Response, NextFunction } from "express";
import { createHospitalService } from "./hospitals.service";

export const createHospital = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const {
      name,
      address,
      email,
      latitude,
      longitude,
      phoneNumbers,
    } = req.body;

    // Parse phone numbers sent through multipart/form-data
    let parsedPhoneNumbers = [];

    if (phoneNumbers) {
      parsedPhoneNumbers = JSON.parse(phoneNumbers);
    }

    const hospital = await createHospitalService(
      {
        name,
        address,
        email,
        latitude: Number(latitude),
        longitude: Number(longitude),
        phoneNumbers: parsedPhoneNumbers,
      },
      req.file as any
    );

    res.status(201).json({
      success: true,
      message: "Hospital created successfully",
      data: hospital,
    });
  } catch (error) {
    next(error);
  }
};
