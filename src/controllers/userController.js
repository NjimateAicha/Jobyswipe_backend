const User= require("../models/user");


exports.getUser = async (req, res) => {
const userId = req.params.id;
const user = await User.findByPk(userId);
if (!user) return res.status(404).json({ message: "User not found" });
res.json(user);
}

exports.modifyUserRole = async (req, res) => {
  try {
    const { id } = req.params;
    const { role } = req.body;
    console.log(`🔄 MODIFY USER ROLE: User ID: ${id}, New role: ${role}`);
    
    const user = await User.findByPk(id);
    if (!user) {
      console.log(`❌ MODIFY USER ROLE: User not found - ID: ${id}`);
      return res.status(404).json({ message: "User not found" });
    }
    
    console.log(`🔍 MODIFY USER ROLE: Current role: ${user.role}, New role: ${role}`);
    user.role = role;
    await user.save();
    
    console.log(`✅ MODIFY USER ROLE: User role updated successfully - ID: ${user.id}, Role: ${user.role}`);
    res.json({ message: "User role updated", user });
    
  } catch (err) {
    console.error(`❌ MODIFY USER ROLE ERROR: ${err.message}`);
    console.error(`❌ MODIFY USER ROLE STACK: ${err.stack}`);
    res.status(500).json({ error: err.message });
  } 
};