const express = require("express");
const cors = require("cors");
const mysql = require("mysql2");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
require("dotenv").config();

const app = express();

app.use(cors());
app.use(express.json());

// ==============================
// DATABASE CONNECTION
// ==============================

const db = mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: process.env.DB_PORT,
    allowPublicKeyRetrieval: true
});

db.connect((err) => {
    if (err) {
        console.log("Database connection failed:", err.message);
    } else {
        console.log("MoveEase Database Connected Successfully!");
    }
});

// ==============================
// BASIC ROUTES
// ==============================

app.get("/", (req, res) => {
    res.send("MoveEase Backend Server is Running!");
});

app.get("/api/test", (req, res) => {
    res.json({
        success: true,
        message: "Welcome to MoveEase API!"
    });
});

app.get("/api/database", (req, res) => {
    db.query("SHOW TABLES", (err, results) => {
        if (err) {
            return res.status(500).json({
                success: false,
                message: err.message
            });
        }

        res.json({
            success: true,
            tables: results
        });
    });
});

// ==============================
// REGISTRATION API
// ==============================

app.post("/api/register", async (req, res) => {
    try {
        const { name, email, password, phone } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({
                success: false,
                message: "Name, email and password are required."
            });
        }

        if (password.length < 6) {
            return res.status(400).json({
                success: false,
                message: "Password must be at least 6 characters."
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const sql = `
            INSERT INTO users (name, email, password, phone)
            VALUES (?, ?, ?, ?)
        `;

        db.query(
            sql,
            [name, email, hashedPassword, phone || null],
            (err, result) => {
                if (err) {
                    if (err.code === "ER_DUP_ENTRY") {
                        return res.status(409).json({
                            success: false,
                            message: "Email already registered."
                        });
                    }

                    console.log("Registration DB Error:", err.message);

                    return res.status(500).json({
                        success: false,
                        message: "Registration failed."
                    });
                }

                const token = jwt.sign(
                    {
                        id: result.insertId,
                        email,
                        role: "customer"
                    },
                    process.env.JWT_SECRET,
                    { expiresIn: "1d" }
                );

                res.status(201).json({
                    success: true,
                    message: "Registration successful!",
                    token,
                    user: {
                        id: result.insertId,
                        name,
                        email,
                        phone: phone || null,
                        role: "customer"
                    }
                });
            }
        );

    } catch (error) {
        console.log("Registration Error:", error.message);

        res.status(500).json({
            success: false,
            message: "Server error."
        });
    }
});

// ==============================
// LOGIN API
// ==============================

console.log("LOGIN ROUTE LOADED");

app.post("/api/login", (req, res) => {
    console.log("LOGIN REQUEST RECEIVED");

    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({
            success: false,
            message: "Email and password are required."
        });
    }

    db.query(
        "SELECT * FROM users WHERE email = ?",
        [email],
        async (err, results) => {
            if (err) {
                console.log("Login DB Error:", err.message);

                return res.status(500).json({
                    success: false,
                    message: "Database error."
                });
            }

            if (results.length === 0) {
                return res.status(401).json({
                    success: false,
                    message: "Invalid email or password."
                });
            }

            try {
                const user = results[0];

                const isMatch = await bcrypt.compare(
                    password,
                    user.password
                );

                if (!isMatch) {
                    return res.status(401).json({
                        success: false,
                        message: "Invalid email or password."
                    });
                }

                const token = jwt.sign(
                    {
                        id: user.id,
                        email: user.email,
                        role: user.role
                    },
                    process.env.JWT_SECRET,
                    { expiresIn: "1d" }
                );

                res.json({
                    success: true,
                    message: "Login successful!",
                    token,
                    user: {
                        id: user.id,
                        name: user.name,
                        email: user.email,
                        phone: user.phone,
                        role: user.role
                    }
                });

            } catch (error) {
                console.log("Login Error:", error.message);

                res.status(500).json({
                    success: false,
                    message: "Login failed."
                });
            }
        }
    );
});

// ==============================
// AUTHENTICATION MIDDLEWARE
// ==============================

function verifyToken(req, res, next) {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({
            success: false,
            message: "Please login first."
        });
    }

    const token = authHeader.split(" ")[1];

    try {
        req.user = jwt.verify(token, process.env.JWT_SECRET);
        next();

    } catch (error) {
        return res.status(401).json({
            success: false,
            message: "Your session has expired. Please login again."
        });
    }
}

function verifyAdmin(req, res, next) {
    if (req.user.role !== "admin") {
        return res.status(403).json({
            success: false,
            message: "Access denied. Admin only."
        });
    }

    next();
}

// ==============================
// PAYMENT CONFIGURATION & HELPERS
// ==============================

const PAYMENT_CASH_NOTE =
    "The remaining balance is payable in cash after the relocation is completed.";

const ADMIN_BKASH_NUMBER =
    process.env.ADMIN_BKASH_NUMBER || "01XXXXXXXXX";

const PAYMENT_AMOUNT_TOLERANCE = 1;

function parsePaymentBookingId(value) {
    const id = Number(value);
    return Number.isInteger(id) && id > 0 ? id : null;
}

function calculatePaymentAmounts(totalCost) {
    const total = Number(totalCost);
    const advance = Math.round(total * 20) / 100;
    const remaining = Math.round((total - advance) * 100) / 100;

    return { total, advance, remaining };
}

function cleanBkashNumber(value) {
    if (typeof value !== "string") {
        return "";
    }

    let number = value.replace(/[\s-]/g, "");

    if (number.startsWith("+880")) {
        number = "0" + number.slice(4);
    } else if (number.startsWith("880")) {
        number = "0" + number.slice(3);
    }

    return /^01[3-9][0-9]{8}$/.test(number) ? number : "";
}

function cleanTransactionId(value) {
    if (typeof value !== "string") {
        return "";
    }

    const id = value.trim().toUpperCase();

    return /^[A-Z0-9]{8,12}$/.test(id) ? id : "";
}

// Separate connection pool for payment review and retry requests
const paymentPool = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: process.env.DB_PORT,
    allowPublicKeyRetrieval: true,
    waitForConnections: true,
    connectionLimit: 5
}).promise();

paymentPool.getConnection()
    .then((connection) => {
        console.log("PAYMENT DATABASE POOL READY");
        connection.release();
    })
    .catch((error) => {
        console.log("Payment database pool failed:", error.message);
    });

// CUSTOMER: GET ADMIN bKASH NUMBER
console.log("PAYMENT CONFIG ROUTE LOADED");

app.get("/api/payment-config", verifyToken, (req, res) => {
    if (!cleanBkashNumber(ADMIN_BKASH_NUMBER)) {
        return res.status(500).json({
            success: false,
            message: "Admin bKash number is not configured correctly."
        });
    }

    res.json({
        success: true,
        adminBkashNumber: ADMIN_BKASH_NUMBER
    });
});

// ==============================
// CREATE BOOKING + PAYMENT API
// ==============================

console.log("BOOKING ROUTES LOADED");

app.post("/api/bookings", verifyToken, async (req, res) => {
    const {
        pickupAddress,
        destinationAddress,
        moveDate,
        packageName,
        vehicleName,
        services,
        floors,
        workers,
        distance,
        estimatedCost,
        senderNumber,
        transactionId,
        paymentAmount
    } = req.body;

    if (
        !pickupAddress ||
        !destinationAddress ||
        !moveDate ||
        !vehicleName
    ) {
        return res.status(400).json({
            success: false,
            message: "Pickup address, destination address, moving date and vehicle are required."
        });
    }

    const today = new Date().toISOString().split("T")[0];

    if (moveDate < today) {
        return res.status(400).json({
            success: false,
            message: "Moving date cannot be in the past."
        });
    }

    const floorsNum = Number(floors);
    const workersNum = Number(workers);
    const distanceNum = Number(distance);
    const costNum = Number(estimatedCost);

    if (!Number.isInteger(floorsNum) || floorsNum < 0) {
        return res.status(400).json({
            success: false,
            message: "Floors must be 0 or more."
        });
    }

    if (!Number.isInteger(workersNum) || workersNum < 1) {
        return res.status(400).json({
            success: false,
            message: "At least 1 worker is required."
        });
    }

    if (!Number.isFinite(distanceNum) || distanceNum < 0) {
        return res.status(400).json({
            success: false,
            message: "Distance must be 0 or more."
        });
    }

    if (!Number.isFinite(costNum) || costNum <= 0) {
        return res.status(400).json({
            success: false,
            message: "Estimated cost must be greater than 0."
        });
    }

    // Validate bKash payment details before creating the booking
    const cleanedSenderNumber = cleanBkashNumber(senderNumber);
    const cleanedTransactionId = cleanTransactionId(transactionId);
    const amountNum = Math.round(Number(paymentAmount) * 100) / 100;

    if (!cleanedSenderNumber) {
        return res.status(400).json({
            success: false,
            message: "Please enter a valid bKash sender number."
        });
    }

    if (!cleanedTransactionId) {
        return res.status(400).json({
            success: false,
            message: "Please enter a valid transaction ID (8 to 12 letters or numbers)."
        });
    }

    if (!Number.isFinite(amountNum) || amountNum <= 0) {
        return res.status(400).json({
            success: false,
            message: "Please enter the amount you sent."
        });
    }

    const { advance, remaining } = calculatePaymentAmounts(costNum);

    if (Math.abs(amountNum - advance) > PAYMENT_AMOUNT_TOLERANCE) {
        return res.status(400).json({
            success: false,
            message: `The advance payment must be ${advance} BDT (20% of the total cost).`
        });
    }

    const selectedServices = Array.isArray(services)
        ? services
        : [];

    const conn = db.promise();

    let transactionStarted = false;

    try {
        const [vehicleRows] = await conn.query(
            "SELECT id FROM vehicles WHERE vehicle_name = ?",
            [vehicleName]
        );

        if (vehicleRows.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Selected vehicle was not found."
            });
        }

        let packageId = null;

        if (packageName) {
            const [packageRows] = await conn.query(
                "SELECT id FROM packages WHERE package_name = ?",
                [packageName]
            );

            if (packageRows.length === 0) {
                return res.status(400).json({
                    success: false,
                    message: "Selected package was not found."
                });
            }

            packageId = packageRows[0].id;
        }

        let serviceRows = [];

        if (selectedServices.length > 0) {
            const [rows] = await conn.query(
                "SELECT id, service_name FROM services WHERE service_name IN (?)",
                [selectedServices]
            );

            serviceRows = rows;

            if (serviceRows.length !== new Set(selectedServices).size) {
                return res.status(400).json({
                    success: false,
                    message: "One of the selected services was not found."
                });
            }
        }

        // Booking and payment are saved together.
        // If either insert fails, neither will be saved.
        await conn.beginTransaction();
        transactionStarted = true;

        const [result] = await conn.query(
            `INSERT INTO bookings
                (user_id, package_id, vehicle_id, pickup_address,
                 destination_address, distance, floors, workers,
                 move_date, estimated_cost)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                req.user.id,
                packageId,
                vehicleRows[0].id,
                pickupAddress,
                destinationAddress,
                distanceNum,
                floorsNum,
                workersNum,
                moveDate,
                costNum
            ]
        );

        const bookingId = result.insertId;

        if (serviceRows.length > 0) {
            const serviceValues = serviceRows.map((service) => [
                bookingId,
                service.id,
                1
            ]);

            await conn.query(
                `INSERT INTO booking_services
                 (booking_id, service_id, quantity)
                 VALUES ?`,
                [serviceValues]
            );
        }

        // Save the bKash payment request with Pending status
        await conn.query(
            `INSERT INTO payments
                (booking_id, payment_method, sender_number, payment_status,
                 amount, transaction_id, payment_date)
             VALUES (?, 'bKash', ?, 'Pending', ?, ?, NOW())`,
            [
                bookingId,
                cleanedSenderNumber,
                amountNum,
                cleanedTransactionId
            ]
        );

        await conn.commit();
        transactionStarted = false;

        res.status(201).json({
            success: true,
            message: "Booking and payment details submitted successfully. Please wait for admin verification.",
            bookingId,
            paymentStatus: "Pending",
            totalCost: costNum,
            advanceAmount: advance,
            remainingBalance: remaining
        });

    } catch (error) {
        if (transactionStarted) {
            try {
                await conn.rollback();
            } catch (rollbackError) {
                console.log("Booking rollback error:", rollbackError.message);
            }
        }

        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                success: false,
                message: "This transaction ID has already been used."
            });
        }

        console.log("Booking and Payment Error:", error.message);

        res.status(500).json({
            success: false,
            message: "Could not save the booking and payment details."
        });
    }
});

// ==============================
// CUSTOMER BOOKINGS API
// ==============================

console.log("GET BOOKINGS ROUTE LOADED");

app.get("/api/bookings", verifyToken, async (req, res) => {
    const conn = db.promise();

    try {
        const [bookings] = await conn.query(
            `SELECT b.id,
                    b.pickup_address,
                    b.destination_address,
                    DATE_FORMAT(b.move_date, '%Y-%m-%d') AS move_date,
                    b.estimated_cost,
                    b.booking_status,
                    b.distance,
                    b.floors,
                    b.workers,
                    p.package_name,
                    v.vehicle_name
             FROM bookings b
             JOIN vehicles v ON v.id = b.vehicle_id
             LEFT JOIN packages p ON p.id = b.package_id
             WHERE b.user_id = ?
             ORDER BY b.id DESC`,
            [req.user.id]
        );

        if (bookings.length > 0) {
            const ids = bookings.map((booking) => booking.id);

            const [serviceRows] = await conn.query(
                `SELECT bs.booking_id, s.service_name
                 FROM booking_services bs
                 JOIN services s ON s.id = bs.service_id
                 WHERE bs.booking_id IN (?)`,
                [ids]
            );

            bookings.forEach((booking) => {
                booking.services = serviceRows
                    .filter((row) => row.booking_id === booking.id)
                    .map((row) => row.service_name);
            });
        }

        res.json({
            success: true,
            bookings
        });

    } catch (error) {
        console.log("Get Bookings Error:", error.message);

        res.status(500).json({
            success: false,
            message: "Could not load your bookings."
        });
    }
});

// ==============================
// PROFILE APIs
// ==============================

console.log("PROFILE ROUTES LOADED");

app.get("/api/profile", verifyToken, async (req, res) => {
    try {
        const [rows] = await db.promise().query(
            "SELECT id, name, email, phone FROM users WHERE id = ?",
            [req.user.id]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "User not found."
            });
        }

        res.json({
            success: true,
            user: rows[0]
        });

    } catch (error) {
        console.log("Get Profile Error:", error.message);

        res.status(500).json({
            success: false,
            message: "Could not load your profile."
        });
    }
});

app.put("/api/profile", verifyToken, async (req, res) => {
    const name = typeof req.body.name === "string"
        ? req.body.name.trim()
        : "";

    const phone = typeof req.body.phone === "string"
        ? req.body.phone.trim()
        : "";

    if (!name) {
        return res.status(400).json({
            success: false,
            message: "Name is required."
        });
    }

    if (name.length > 100) {
        return res.status(400).json({
            success: false,
            message: "Name is too long."
        });
    }

    if (phone && !/^[0-9+\-\s()]{6,20}$/.test(phone)) {
        return res.status(400).json({
            success: false,
            message: "Please enter a valid phone number."
        });
    }

    try {
        const conn = db.promise();

        await conn.query(
            "UPDATE users SET name = ?, phone = ? WHERE id = ?",
            [name, phone || null, req.user.id]
        );

        const [rows] = await conn.query(
            "SELECT id, name, email, phone FROM users WHERE id = ?",
            [req.user.id]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "User not found."
            });
        }

        res.json({
            success: true,
            message: "Profile updated successfully!",
            user: rows[0]
        });

    } catch (error) {
        console.log("Update Profile Error:", error.message);

        res.status(500).json({
            success: false,
            message: "Could not update your profile."
        });
    }
});

// ==============================
// ADMIN BOOKINGS API
// ==============================

console.log("ADMIN BOOKINGS ROUTE LOADED");

app.get(
    "/api/admin/bookings",
    verifyToken,
    verifyAdmin,
    async (req, res) => {
        const conn = db.promise();

        try {
            const [bookings] = await conn.query(
                `SELECT
                    b.id,
                    b.user_id,
                    u.name AS customer_name,
                    u.email AS customer_email,
                    u.phone AS customer_phone,
                    b.pickup_address,
                    b.destination_address,
                    DATE_FORMAT(b.move_date, '%Y-%m-%d') AS move_date,
                    b.distance,
                    b.floors,
                    b.workers,
                    b.estimated_cost,
                    b.booking_status,
                    p.package_name,
                    v.vehicle_name
                 FROM bookings b
                 JOIN users u ON u.id = b.user_id
                 JOIN vehicles v ON v.id = b.vehicle_id
                 LEFT JOIN packages p ON p.id = b.package_id
                 ORDER BY b.id DESC`
            );

            if (bookings.length > 0) {
                const bookingIds = bookings.map((booking) => booking.id);

                const [serviceRows] = await conn.query(
                    `SELECT bs.booking_id, s.service_name
                     FROM booking_services bs
                     JOIN services s ON s.id = bs.service_id
                     WHERE bs.booking_id IN (?)`,
                    [bookingIds]
                );

                bookings.forEach((booking) => {
                    booking.services = serviceRows
                        .filter((row) => row.booking_id === booking.id)
                        .map((row) => row.service_name);
                });
            }

            res.json({
                success: true,
                totalBookings: bookings.length,
                bookings
            });

        } catch (error) {
            console.log("Admin Get Bookings Error:", error.message);

            res.status(500).json({
                success: false,
                message: "Could not load all bookings."
            });
        }
    }
);

// ==============================
// ADMIN UPDATE BOOKING STATUS
// ==============================

console.log("ADMIN STATUS UPDATE ROUTE LOADED");

app.put(
    "/api/admin/bookings/:id/status",
    verifyToken,
    verifyAdmin,
    async (req, res) => {
        const bookingId = Number(req.params.id);
        const { status } = req.body;

        const allowedStatuses = [
            "Pending",
            "Confirmed",
            "Completed",
            "Cancelled"
        ];

        if (!Number.isInteger(bookingId) || bookingId < 1) {
            return res.status(400).json({
                success: false,
                message: "Invalid booking ID."
            });
        }

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid booking status."
            });
        }

        try {
            const conn = db.promise();

            const [existingBooking] = await conn.query(
                "SELECT id FROM bookings WHERE id = ?",
                [bookingId]
            );

            if (existingBooking.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Booking not found."
                });
            }

            // A booking can only be Confirmed after payment approval
            if (status === "Confirmed") {
                const [approvedPayments] = await conn.query(
                    `SELECT id FROM payments
                     WHERE booking_id = ?
                       AND payment_method = 'bKash'
                       AND payment_status = 'Approved'
                     LIMIT 1`,
                    [bookingId]
                );

                if (approvedPayments.length === 0) {
                    return res.status(409).json({
                        success: false,
                        message: "This booking cannot be confirmed before its bKash payment is approved."
                    });
                }
            }

            await conn.query(
                "UPDATE bookings SET booking_status = ? WHERE id = ?",
                [status, bookingId]
            );

            res.json({
                success: true,
                message: "Booking status updated successfully!",
                bookingId,
                status
            });

        } catch (error) {
            console.log("Admin Update Booking Error:", error.message);

            res.status(500).json({
                success: false,
                message: "Could not update booking status."
            });
        }
    }
);

// ==============================
// ADMIN WORKER MANAGEMENT APIs
// ==============================

console.log("ADMIN WORKER ROUTES LOADED");

app.get(
    "/api/admin/workers",
    verifyToken,
    verifyAdmin,
    async (req, res) => {
        try {
            const [workers] = await db.promise().query(
                `SELECT id, name, phone, worker_type, availability
                 FROM workers
                 ORDER BY id DESC`
            );

            res.json({
                success: true,
                workers
            });

        } catch (error) {
            console.log("Get Workers Error:", error.message);

            res.status(500).json({
                success: false,
                message: "Could not load workers."
            });
        }
    }
);

app.post(
    "/api/admin/workers",
    verifyToken,
    verifyAdmin,
    async (req, res) => {
        const name = typeof req.body.name === "string"
            ? req.body.name.trim()
            : "";

        const phone = typeof req.body.phone === "string"
            ? req.body.phone.trim()
            : "";

        const workerType = typeof req.body.worker_type === "string"
            ? req.body.worker_type.trim()
            : "";

        if (!name || !phone || !workerType) {
            return res.status(400).json({
                success: false,
                message: "Worker name, phone and worker type are required."
            });
        }

        try {
            const [result] = await db.promise().query(
                `INSERT INTO workers
                 (name, phone, worker_type, availability)
                 VALUES (?, ?, ?, ?)`,
                [name, phone, workerType, "Available"]
            );

            res.status(201).json({
                success: true,
                message: "Worker added successfully!",
                workerId: result.insertId
            });

        } catch (error) {
            console.log("Add Worker Error:", error.message);

            res.status(500).json({
                success: false,
                message: "Could not add worker."
            });
        }
    }
);

app.put(
    "/api/admin/workers/:id/availability",
    verifyToken,
    verifyAdmin,
    async (req, res) => {
        const workerId = Number(req.params.id);
        const { availability } = req.body;

        const allowedAvailability = [
            "Available",
            "Unavailable",
            "Busy"
        ];

        if (!Number.isInteger(workerId) || workerId < 1) {
            return res.status(400).json({
                success: false,
                message: "Invalid worker ID."
            });
        }

        if (!allowedAvailability.includes(availability)) {
            return res.status(400).json({
                success: false,
                message: "Invalid availability status."
            });
        }

        try {
            const [result] = await db.promise().query(
                "UPDATE workers SET availability = ? WHERE id = ?",
                [availability, workerId]
            );

            if (result.affectedRows === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Worker not found."
                });
            }

            res.json({
                success: true,
                message: "Worker availability updated!",
                workerId,
                availability
            });

        } catch (error) {
            console.log("Update Worker Error:", error.message);

            res.status(500).json({
                success: false,
                message: "Could not update worker availability."
            });
        }
    }
);

// ==============================
// CUSTOMER PAYMENT INFORMATION
// ==============================

console.log("PAYMENT ROUTES LOADED");
console.log("bKASH MANUAL PAYMENT ROUTES LOADED");

// GET PAYMENT INFORMATION FOR A BOOKING
app.get("/api/bookings/:id/payment", verifyToken, async (req, res) => {
    const bookingId = parsePaymentBookingId(req.params.id);

    if (!bookingId) {
        return res.status(400).json({
            success: false,
            message: "Invalid booking ID."
        });
    }

    const conn = db.promise();

    try {
        const [bookingRows] = await conn.query(
            `SELECT id, estimated_cost, booking_status
             FROM bookings
             WHERE id = ? AND user_id = ?`,
            [bookingId, req.user.id]
        );

        if (bookingRows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Booking not found."
            });
        }

        const [payments] = await conn.query(
            `SELECT id, payment_status, amount, transaction_id,
                    sender_number, payment_date, reviewed_at
             FROM payments
             WHERE booking_id = ? AND payment_method = 'bKash'
             ORDER BY id DESC`,
            [bookingId]
        );

        const { total, advance, remaining } =
            calculatePaymentAmounts(bookingRows[0].estimated_cost);

        const latest = payments[0];
        const paymentStatus = latest
            ? latest.payment_status
            : "Not Submitted";

        const canSubmit =
            bookingRows[0].booking_status === "Pending" &&
            (!latest || latest.payment_status === "Rejected");

        res.json({
            success: true,
            bookingId,
            bookingStatus: bookingRows[0].booking_status,
            totalCost: total,
            advanceAmount: advance,
            remainingBalance: remaining,
            adminBkashNumber: ADMIN_BKASH_NUMBER,
            paymentStatus,
            canSubmit,
            remainingNote: PAYMENT_CASH_NOTE,
            payments
        });

    } catch (error) {
        console.log("Get Payment Error:", error.message);

        res.status(500).json({
            success: false,
            message: "Could not load the payment information."
        });
    }
});

// RETRY PAYMENT FOR AN EXISTING BOOKING
app.post("/api/bookings/:id/submit-payment", verifyToken, async (req, res) => {
    const bookingId = parsePaymentBookingId(req.params.id);

    if (!bookingId) {
        return res.status(400).json({
            success: false,
            message: "Invalid booking ID."
        });
    }

    const senderNumber = cleanBkashNumber(req.body.senderNumber);
    const transactionId = cleanTransactionId(req.body.transactionId);
    const amount = Math.round(Number(req.body.amount) * 100) / 100;

    if (!senderNumber) {
        return res.status(400).json({
            success: false,
            message: "Please enter a valid bKash number."
        });
    }

    if (!transactionId) {
        return res.status(400).json({
            success: false,
            message: "Please enter a valid transaction ID."
        });
    }

    if (!Number.isFinite(amount) || amount <= 0) {
        return res.status(400).json({
            success: false,
            message: "Please enter the amount you sent."
        });
    }

    let connection;

    try {
        connection = await paymentPool.getConnection();
        await connection.beginTransaction();

        const [bookingRows] = await connection.query(
            `SELECT id, estimated_cost, booking_status
             FROM bookings
             WHERE id = ? AND user_id = ?
             FOR UPDATE`,
            [bookingId, req.user.id]
        );

        if (bookingRows.length === 0) {
            await connection.rollback();

            return res.status(404).json({
                success: false,
                message: "Booking not found."
            });
        }

        if (bookingRows[0].booking_status !== "Pending") {
            await connection.rollback();

            return res.status(409).json({
                success: false,
                message: "Payment can only be submitted for a Pending booking."
            });
        }

        const [activePayments] = await connection.query(
            `SELECT id, payment_status
             FROM payments
             WHERE booking_id = ?
               AND payment_method = 'bKash'
               AND payment_status IN ('Pending', 'Approved')
             FOR UPDATE`,
            [bookingId]
        );

        if (activePayments.length > 0) {
            await connection.rollback();

            return res.status(409).json({
                success: false,
                message: "A payment for this booking is already waiting for verification or approved."
            });
        }

        const { advance } =
            calculatePaymentAmounts(bookingRows[0].estimated_cost);

        if (!(advance > 0)) {
            await connection.rollback();

            return res.status(400).json({
                success: false,
                message: "This booking has no cost to pay an advance for."
            });
        }

        if (Math.abs(amount - advance) > PAYMENT_AMOUNT_TOLERANCE) {
            await connection.rollback();

            return res.status(400).json({
                success: false,
                message: `The advance payment must be ${advance} BDT (20% of the total cost).`
            });
        }

        await connection.query(
            `INSERT INTO payments
                (booking_id, payment_method, sender_number, payment_status,
                 amount, transaction_id, payment_date)
             VALUES (?, 'bKash', ?, 'Pending', ?, ?, NOW())`,
            [bookingId, senderNumber, amount, transactionId]
        );

        await connection.commit();

        res.status(201).json({
            success: true,
            message: "Payment details submitted. Please wait for the admin to verify your payment.",
            bookingId,
            paymentStatus: "Pending"
        });

    } catch (error) {
        if (connection) {
            try {
                await connection.rollback();
            } catch (rollbackError) {
                // Nothing to roll back
            }
        }

        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                success: false,
                message: "This transaction ID has already been used."
            });
        }

        if (
            error.code === "ER_LOCK_WAIT_TIMEOUT" ||
            error.code === "ER_LOCK_DEADLOCK"
        ) {
            return res.status(409).json({
                success: false,
                message: "Another request for this booking is being processed. Please try again."
            });
        }

        console.log("Submit Payment Error:", error.message);

        res.status(500).json({
            success: false,
            message: "Could not submit the payment details."
        });

    } finally {
        if (connection) {
            connection.release();
        }
    }
});

// ==============================
// ADMIN PAYMENT APIs
// ==============================

app.get(
    "/api/admin/payments",
    verifyToken,
    verifyAdmin,
    async (req, res) => {
        try {
            const [rows] = await db.promise().query(
                `SELECT
                    p.id AS payment_id,
                    p.booking_id,
                    u.name AS customer_name,
                    u.email AS customer_email,
                    u.phone AS customer_phone,
                    p.sender_number,
                    p.transaction_id,
                    p.amount AS submitted_amount,
                    b.estimated_cost,
                    b.booking_status,
                    p.payment_status,
                    p.payment_date,
                    p.reviewed_at
                 FROM payments p
                 JOIN bookings b ON b.id = p.booking_id
                 JOIN users u ON u.id = b.user_id
                 WHERE p.payment_method = 'bKash'
                 ORDER BY (p.payment_status = 'Pending') DESC, p.id DESC`
            );

            const payments = rows.map((row) => ({
                ...row,
                expected_advance:
                    calculatePaymentAmounts(row.estimated_cost).advance
            }));

            res.json({
                success: true,
                payments
            });

        } catch (error) {
            console.log("Admin Get Payments Error:", error.message);

            res.status(500).json({
                success: false,
                message: "Could not load the payment requests."
            });
        }
    }
);

// APPROVE OR REJECT PAYMENT
async function reviewPayment(req, res, decision) {
    const paymentId = parsePaymentBookingId(req.params.id);

    if (!paymentId) {
        return res.status(400).json({
            success: false,
            message: "Invalid payment ID."
        });
    }

    let connection;

    try {
        connection = await paymentPool.getConnection();
        await connection.beginTransaction();

        const [found] = await connection.query(
            `SELECT booking_id
             FROM payments
             WHERE id = ? AND payment_method = 'bKash'`,
            [paymentId]
        );

        if (found.length === 0) {
            await connection.rollback();

            return res.status(404).json({
                success: false,
                message: "Payment request not found."
            });
        }

        const bookingId = found[0].booking_id;

        const [bookingRows] = await connection.query(
            "SELECT id, booking_status FROM bookings WHERE id = ? FOR UPDATE",
            [bookingId]
        );

        const [paymentRows] = await connection.query(
            "SELECT id, payment_status FROM payments WHERE id = ? FOR UPDATE",
            [paymentId]
        );

        if (
            bookingRows.length === 0 ||
            paymentRows.length === 0
        ) {
            await connection.rollback();

            return res.status(404).json({
                success: false,
                message: "Booking or payment request not found."
            });
        }

        if (paymentRows[0].payment_status !== "Pending") {
            await connection.rollback();

            return res.status(409).json({
                success: false,
                message: "This payment request has already been reviewed."
            });
        }

        if (decision === "approve") {
            if (bookingRows[0].booking_status === "Cancelled") {
                await connection.rollback();

                return res.status(409).json({
                    success: false,
                    message: "This booking is cancelled, so its payment cannot be approved."
                });
            }

            await connection.query(
                `UPDATE payments
                 SET payment_status = 'Approved', reviewed_at = NOW()
                 WHERE id = ?`,
                [paymentId]
            );

            await connection.query(
                `UPDATE bookings
                 SET booking_status = 'Confirmed'
                 WHERE id = ? AND booking_status = 'Pending'`,
                [bookingId]
            );

        } else {
            await connection.query(
                `UPDATE payments
                 SET payment_status = 'Rejected', reviewed_at = NOW()
                 WHERE id = ?`,
                [paymentId]
            );
        }

        await connection.commit();

        res.json({
            success: true,
            message: decision === "approve"
                ? "Payment approved and booking confirmed."
                : "Payment rejected. The booking was not confirmed.",
            paymentId,
            bookingId,
            paymentStatus: decision === "approve"
                ? "Approved"
                : "Rejected"
        });

    } catch (error) {
        if (connection) {
            try {
                await connection.rollback();
            } catch (rollbackError) {
                // Nothing to roll back
            }
        }

        console.log("Review Payment Error:", error.message);

        res.status(500).json({
            success: false,
            message: "Could not update the payment request."
        });

    } finally {
        if (connection) {
            connection.release();
        }
    }
}

// ADMIN: APPROVE PAYMENT
app.put(
    "/api/admin/payments/:id/approve",
    verifyToken,
    verifyAdmin,
    (req, res) => reviewPayment(req, res, "approve")
);

// ADMIN: REJECT PAYMENT
app.put(
    "/api/admin/payments/:id/reject",
    verifyToken,
    verifyAdmin,
    (req, res) => reviewPayment(req, res, "reject")
);

// ==============================
// START SERVER
// ==============================

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`MoveEase server running on port ${PORT}`);
});