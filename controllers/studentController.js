const mongoose = require("mongoose");
const Student = require("../models/Student");

/**
 * Create a new student record.
 * @param {import("express").Request} req
 * @param {import("express").Response} res
 * @returns {Promise<void>}
 */
const createStudent = async (req, res) => {
  try {
    const { name, email, course } = req.body;

    const student = await Student.create({ name, email, course });

    res.status(201).json({
      success: true,
      data: student,
    });
  } catch (error) {
    if (error.name === "ValidationError" || error.code === 11000) {
      const message =
        error.code === 11000
          ? "Email already exists"
          : error.message || "Validation failed";

      res.status(400).json({
        success: false,
        error: message,
      });
      return;
    }

    res.status(500).json({
      success: false,
      error: "Failed to create student",
    });
  }
};

/**
 * Get all students.
 * @param {import("express").Request} req
 * @param {import("express").Response} res
 * @returns {Promise<void>}
 */
const getAllStudents = async (req, res) => {
  try {
    const students = await Student.find().sort({ createdAt: -1 });

    if (students.length === 0) {
      res.status(404).json({
        success: false,
        error: "No students found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: students,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: "Failed to fetch students",
    });
  }
};

/**
 * Get one student by MongoDB ObjectId.
 * @param {import("express").Request} req
 * @param {import("express").Response} res
 * @returns {Promise<void>}
 */
const getStudentById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({
        success: false,
        error: "Invalid ID format",
      });
      return;
    }

    const student = await Student.findById(id);

    if (!student) {
      res.status(404).json({
        success: false,
        error: "Student not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: student,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: "Failed to fetch student",
    });
  }
};

/**
 * Update an existing student by MongoDB ObjectId.
 * @param {import("express").Request} req
 * @param {import("express").Response} res
 * @returns {Promise<void>}
 */
const updateStudent = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({
        success: false,
        error: "Invalid ID format",
      });
      return;
    }

    const updates = {};
    const allowedFields = ["name", "email", "course"];

    allowedFields.forEach((field) => {
      if (Object.prototype.hasOwnProperty.call(req.body, field)) {
        updates[field] = req.body[field];
      }
    });

    if (Object.keys(updates).length === 0) {
      res.status(400).json({
        success: false,
        error: "No valid fields provided for update",
      });
      return;
    }

    const updatedStudent = await Student.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
    });

    if (!updatedStudent) {
      res.status(404).json({
        success: false,
        error: "Student not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: updatedStudent,
    });
  } catch (error) {
    if (error.name === "ValidationError" || error.code === 11000) {
      const message =
        error.code === 11000
          ? "Email already exists"
          : error.message || "Invalid input";

      res.status(400).json({
        success: false,
        error: message,
      });
      return;
    }

    res.status(500).json({
      success: false,
      error: "Failed to update student",
    });
  }
};

/**
 * Delete a student by MongoDB ObjectId.
 * @param {import("express").Request} req
 * @param {import("express").Response} res
 * @returns {Promise<void>}
 */
const deleteStudent = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({
        success: false,
        error: "Invalid ID format",
      });
      return;
    }

    const deletedStudent = await Student.findByIdAndDelete(id);

    if (!deletedStudent) {
      res.status(404).json({
        success: false,
        error: "Student not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: {
        message: "Record Deleted Successfully",
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: "Failed to delete student",
    });
  }
};

module.exports = {
  createStudent,
  getAllStudents,
  getStudentById,
  updateStudent,
  deleteStudent,
};
