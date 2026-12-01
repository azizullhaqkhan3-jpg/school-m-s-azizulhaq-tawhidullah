const jwt = require("jsonwebtoken");

// =====================================================
// AUTHENTICATION
// =====================================================

const protect = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    // Check Authorization header
    if (
      !authHeader ||
      !authHeader.startsWith("Bearer ")
    ) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    // Get token
    const token = authHeader.split(" ")[1];

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Authentication token is missing.",
      });
    }

    // Check JWT secret
    if (!process.env.JWT_SECRET) {
      console.error(
        "JWT_SECRET is not configured in environment variables."
      );

      return res.status(500).json({
        success: false,
        message:
          "Server authentication configuration error.",
      });
    }

    // Verify token
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    // Make sure decoded token contains required information
    if (!decoded || !decoded.id || !decoded.role) {
      return res.status(401).json({
        success: false,
        message: "Invalid authentication token.",
      });
    }

    // Normalize role
    const role = String(decoded.role).toUpperCase();

    const allowedRoles = [
      "ADMIN",
      "TEACHER",
      "STUDENT",
      "PARENT",
    ];

    if (!allowedRoles.includes(role)) {
      return res.status(403).json({
        success: false,
        message: "Invalid user role.",
      });
    }

    // Attach authenticated user to request
    req.user = {
      ...decoded,
      id: Number(decoded.id),
      role,
    };

    next();
  } catch (error) {
    console.error(
      "AUTHENTICATION ERROR:",
      error.message
    );

    // Token expired
    if (error.name === "TokenExpiredError") {
      return res.status(401).json({
        success: false,
        message:
          "Your session has expired. Please login again.",
      });
    }

    // Invalid token
    if (error.name === "JsonWebTokenError") {
      return res.status(401).json({
        success: false,
        message: "Invalid authentication token.",
      });
    }

    return res.status(401).json({
      success: false,
      message: "Authentication failed.",
    });
  }
};

// =====================================================
// ROLE AUTHORIZATION
// =====================================================

const authorize = (...roles) => {
  return (req, res, next) => {
    // User must be authenticated first
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    // Normalize allowed roles
    const allowedRoles = roles.map((role) =>
      String(role).toUpperCase()
    );

    // Current user role
    const userRole = String(
      req.user.role
    ).toUpperCase();

    // Check role
    if (!allowedRoles.includes(userRole)) {
      return res.status(403).json({
        success: false,
        message:
          "Access denied. You do not have permission to perform this action.",
      });
    }

    next();
  };
};

// =====================================================
// ADMIN ONLY
// =====================================================

const adminOnly = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: "Authentication required.",
    });
  }

  if (req.user.role !== "ADMIN") {
    return res.status(403).json({
      success: false,
      message:
        "Access denied. Administrator permission required.",
    });
  }

  next();
};

// =====================================================
// ADMIN + TEACHER
// =====================================================

const adminOrTeacher = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: "Authentication required.",
    });
  }

  if (
    !["ADMIN", "TEACHER"].includes(
      req.user.role
    )
  ) {
    return res.status(403).json({
      success: false,
      message:
        "Access denied. Admin or Teacher permission required.",
    });
  }

  next();
};

// =====================================================
// ALL AUTHENTICATED USERS
// =====================================================

const authenticatedOnly = (
  req,
  res,
  next
) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: "Authentication required.",
    });
  }

  next();
};

// =====================================================
// STUDENT OWN RESOURCE AUTHORIZATION
// =====================================================
// ADMIN    -> Can access any student's data
// TEACHER  -> Can access any student's data
// STUDENT  -> Can access only own data
// =====================================================

const authorizeStudent = (
  req,
  res,
  next
) => {
  try {
    // Authentication check
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    // ---------------------------------------------
    // ADMIN
    // ---------------------------------------------

    if (req.user.role === "ADMIN") {
      return next();
    }

    // ---------------------------------------------
    // TEACHER
    // ---------------------------------------------

    if (req.user.role === "TEACHER") {
      return next();
    }

    // ---------------------------------------------
    // STUDENT
    // ---------------------------------------------

    if (req.user.role === "STUDENT") {
      const requestedStudentId = Number(
        req.params.studentId
      );

      // Validate requested student ID
      if (
        !Number.isInteger(
          requestedStudentId
        ) ||
        requestedStudentId <= 0
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid student ID.",
        });
      }

      // Student ID must exist inside JWT
      if (!req.user.studentId) {
        return res.status(403).json({
          success: false,
          message:
            "Student account is not properly linked to a student profile.",
        });
      }

      const loggedInStudentId = Number(
        req.user.studentId
      );

      // Compare IDs
      if (
        loggedInStudentId !==
        requestedStudentId
      ) {
        return res.status(403).json({
          success: false,
          message:
            "Access denied. You can only access your own student data.",
        });
      }

      return next();
    }

    // ---------------------------------------------
    // Invalid role
    // ---------------------------------------------

    return res.status(403).json({
      success: false,
      message: "Access denied.",
    });
  } catch (error) {
    console.error(
      "AUTHORIZE STUDENT ERROR:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Server error during authorization.",
    });
  }
};

// =====================================================
// EXPORT
// =====================================================

module.exports = {
  protect,
  authorize,
  adminOnly,
  adminOrTeacher,
  authenticatedOnly,
  authorizeStudent,
};