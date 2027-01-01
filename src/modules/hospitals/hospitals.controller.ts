
import { Request, Response, NextFunction } from "express";
import { createHospitalService, deleteHospitalService, getAllHospitalsService, getHospitalByIdService, getNearbyHospitalsService, updateHospitalService } from "./hospitals.service";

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
export const updateHospital = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const id = Array.isArray(req.params.id)
      ? req.params.id[0]
      : req.params.id;

    const {
      name,
      address,
      email,
      latitude,
      longitude,
      isActive,
      phoneNumbers,
    } = req.body;

    let parsedPhoneNumbers;

    if (phoneNumbers !== undefined) {
      try {
        parsedPhoneNumbers = JSON.parse(phoneNumbers);

        if (!Array.isArray(parsedPhoneNumbers)) {
          return res.status(400).json({
            success: false,
            message: "phoneNumbers must be an array",
          });
        }

        const invalidPhone = parsedPhoneNumbers.some(
          (phone) =>
            !phone ||
            typeof phone.phoneNumber !== "string" ||
            !phone.phoneNumber.trim()
        );

        if (invalidPhone) {
          return res.status(400).json({
            success: false,
            message: "Each phone number must contain a valid phoneNumber",
          });
        }
      } catch {
        return res.status(400).json({
          success: false,
          message: "Invalid phoneNumbers JSON",
        });
      }
    }

    const hospital = await updateHospitalService(
      id,
      {
        ...(name !== undefined && { name }),
        ...(address !== undefined && { address }),
        ...(email !== undefined && { email }),
        ...(latitude !== undefined && {
          latitude: Number(latitude),
        }),
        ...(longitude !== undefined && {
          longitude: Number(longitude),
        }),
        ...(isActive !== undefined && {
          isActive: isActive === "true" || isActive === true,
        }),
        ...(parsedPhoneNumbers !== undefined && {
          phoneNumbers: parsedPhoneNumbers,
        }),
      },
      req.file as any
    );

    return res.status(200).json({
      success: true,
      message: "Hospital updated successfully",
      data: hospital,
    });
  } catch (error) {
    next(error);
  }
};
export const getAllHospitals = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);

    const limit = Math.min(
      100,
      Math.max(1, Number(req.query.limit) || 10)
    );

    const result = await getAllHospitalsService(page, limit);

    return res.status(200).json({
      success: true,
      message: "Hospitals retrieved successfully",
      data: result.hospitals,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteHospital = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const id = Array.isArray(req.params.id)
      ? req.params.id[0]
      : req.params.id;

    const deletedHospital = await deleteHospitalService(id);

    return res.status(200).json({
      success: true,
      message: "Hospital deleted successfully",
      data: deletedHospital,
    });
  } catch (error) {
    next(error);
  }
};

export const getHospitalById = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const id = Array.isArray(req.params.id)
      ? req.params.id[0]
      : req.params.id;
    const hospital = await getHospitalByIdService(id);

    return res.status(200).json({
      success: true,
      message: "Hospital details retrieved successfully",
      data: hospital,
    });
  } catch (error) {
    next(error);
  }
};
export const getNearbyHospitals = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const latitude = Number(req.query.latitude);
    const longitude = Number(req.query.longitude);
    const radius = req.query.radius === undefined
      ? 10
      : Number(req.query.radius);

    if (
      req.query.latitude === undefined ||
      req.query.longitude === undefined ||
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      latitude < -90 ||
      latitude > 90 ||
      longitude < -180 ||
      longitude > 180
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid latitude and longitude are required",
      });
    }

    if (!Number.isFinite(radius) || radius <= 0 || radius > 500) {
      return res.status(400).json({
        success: false,
        message: "Radius must be greater than 0 and at most 500 km",
      });
    }

    const hospitals = await getNearbyHospitalsService(
      latitude,
      longitude,
      radius
    );

    return res.status(200).json({
      success: true,
      message: "Nearby hospitals retrieved successfully",
      count: hospitals.length,
      search: {
        latitude,
        longitude,
        radius,
      },
      data: hospitals,
    });
  } catch (error) {
    next(error);
  }
};