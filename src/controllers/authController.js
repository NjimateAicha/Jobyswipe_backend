const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/user");

exports.register = async (req, res) => {
  try {
    const { email, password, role } = req.body;
    console.log(`📤 REGISTER: Attempting to register user with email: ${email}, role: ${role}`);

    // check if user exists
    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      console.log(`❌ REGISTER: User already exists with email: ${email}`);
      return res.status(400).json({ message: "User already exists" });
    }

    // hash password
    console.log(`🔐 REGISTER: Hashing password for user: ${email}`);
    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({ email, password: hashedPassword, role });
    console.log(`✅ REGISTER: User created successfully - ID: ${user.id}, Email: ${email}, Role: ${role}`);

    res.status(201).json({ message: "User created", user });
  } catch (error) {
    console.error(`❌ REGISTER ERROR: ${error.message}`);
    console.error(`❌ REGISTER STACK: ${error.stack}`);
    res.status(500).json({ error: error.message });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    console.log(`📤 LOGIN: Attempting login for email: ${email}`);

    const user = await User.findOne({ where: { email } });
    if (!user) {
      console.log(`❌ LOGIN: User not found with email: ${email}`);
      return res.status(400).json({ message: "Invalid credentials" });
    }

    console.log(`🔐 LOGIN: Verifying password for user ID: ${user.id}`);
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      console.log(`❌ LOGIN: Invalid password for user ID: ${user.id}, email: ${email}`);
      return res.status(400).json({ message: "Invalid credentials" });
    }

    console.log(`🔑 LOGIN: Generating JWT token for user ID: ${user.id}, role: ${user.role}`);
    const token = jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, {
      expiresIn: "1d",
    });

    console.log(`✅ LOGIN: Login successful for user ID: ${user.id}, email: ${email}`);
    res.json({ message: "Login successful", token });
  } catch (error) {
    console.error(`❌ LOGIN ERROR: ${error.message}`);
    console.error(`❌ LOGIN STACK: ${error.stack}`);
    res.status(500).json({ error: error.message });
  }
};


