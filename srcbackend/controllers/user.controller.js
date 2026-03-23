import mongoose from "mongoose";
import { User } from "../Models/User.js";
import { Note } from "../Models/Notes.js";


// ================= REGISTER =================
const registeruser = async (req, res, next) => {
  try {
    const { username, email, password } = req.body;

    if (!username || !email || !password) {
      return res.status(400).json({ message: "Please enter all required fields" });
    }

    const userexists = await User.findOne({ email });
    if (userexists) {
      return res.status(400).json({ message: "User with email already exists" });
    }

    if (username.length < 2) {
      return res.status(400).json({ message: "Username must be at least 2 characters long" });
    }

    if (password.length < 3) {
      return res.status(400).json({ message: "Password must be at least 3 characters long" });
    }

    const user = await User.create({
      name: username,
      email,
      password
    });

    return res.status(200).json({ message: "Registration successful" });

  } catch (error) {
    next(error);
  }
};


// ================= LOGIN =================
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email) return res.status(400).json({ message: "email is required" });
    if (!password) return res.status(400).json({ message: "password is required" });

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: "no such email exists, kindly register first" });
    }

    const ispasswordvalid = await user.ispasswordcorrect(password);
    if (!ispasswordvalid) {
      return res.status(400).json({ message: "pls enter correct password" });
    }

    const accessToken = user.generateaccesstoken();
    const refreshToken = user.generaterefreshtoken();

    user.refreshtoken = refreshToken;
    await user.save();

    return res.status(200).json({
      message: "user successfully logged in",
      accessToken,
      refreshToken
    });

  } catch (error) {
    next(error);
  }
};


// ================= LOGOUT =================
const logout = async (req, res, next) => {
  try {
    await User.findByIdAndUpdate(req.user._id, {
      $unset: { refreshtoken: "" }
    });

    return res.status(200).json({ message: "user logged out" });

  } catch (error) {
    next(error);
  }
};


// ================= CREATE NOTES =================
const createnotes = async (req, res, next) => {
  try {
    let { title, content, tag } = req.body;

    if (!req.user || !req.user._id) {
      return res.status(401).json({ message: "unauthorized" });
    }

    if (!title) title = "Untitled";
    if (!content) content = "empty note";
    if (!tag) tag = "General";

    const newnote = await Note.create({
      title,
      content,
      tag,
      user: req.user._id
    });

    return res.status(200).json({
      message: "Note saved successfully",
      note: newnote
    });

  } catch (error) {
    next(error);
  }
};


// ================= FETCH NOTES =================
const fetchallnotes = async (req, res, next) => {
  try {
    if (!req.user || !req.user._id) {
      return res.status(401).json({ message: "unauthorized" });
    }

    const notes = await Note.find({ user: req.user._id })
      .sort({ createdAt: -1 });

    return res.status(200).json({
      total: notes.length,
      notes
    });

  } catch (error) {
    next(error);
  }
};


// ================= UPDATE NOTES =================
const updatenotes = async (req, res, next) => {
  try {
    const { noteid } = req.params;
    const { title, tag, content } = req.body;

    if (!noteid) {
      return res.status(400).json({ message: "note id required" });
    }

    const note = await Note.findOne({
      _id: noteid,
      user: req.user._id
    });

    if (!note) {
      return res.status(400).json({ message: "note not found or unauthorized" });
    }

    if (title !== undefined) note.title = title;
    if (tag !== undefined) note.tag = tag;
    if (content !== undefined) note.content = content;

    await note.save();

    return res.status(200).json({
      message: "note updated successfully",
      note
    });

  } catch (error) {
    next(error);
  }
};


// ================= DELETE NOTES =================
const deletenotes = async (req, res, next) => {
  try {
    const { noteid } = req.params;

    const note = await Note.findOne({
      _id: noteid,
      user: req.user._id
    });

    if (!note) {
      return res.status(400).json({ message: "no such note exists or unauthorized" });
    }

    await Note.findByIdAndDelete(noteid);

    return res.status(200).json({ message: "note deleted successfully" });

  } catch (error) {
    next(error);
  }
};


// ================= UPDATE USER =================
const updateuser = async (req, res, next) => {
  try {
    const { username, email } = req.body;

    if (!username || !email) {
      return res.status(400).json({ message: "pls enter username and email" });
    }

    const existing = await User.findOne({ email });
    if (existing && existing._id.toString() !== req.user._id) {
      return res.status(400).json({ message: "email already in use" });
    }

    await User.findByIdAndUpdate(req.user._id, {
      name: username,
      email
    });

    return res.status(200).json({ message: "user updated successfully" });

  } catch (error) {
    next(error);
  }
};


// ================= UPDATE PASSWORD =================
const updatepassword = async (req, res, next) => {
  try {
    const { oldpassword, newpassword } = req.body;

    if (!oldpassword || !newpassword) {
      return res.status(400).json({ message: "pls fill all fields" });
    }

    const user = await User.findById(req.user._id);

    const isValid = await user.ispasswordcorrect(oldpassword);
    if (!isValid) {
      return res.status(400).json({ message: "incorrect password" });
    }

    user.password = newpassword;
    await user.save();

    return res.status(200).json({ message: "password updated successfully" });

  } catch (error) {
    next(error);
  }
};


// ================= DELETE USER =================
const deleteuser = async (req, res, next) => {
  try {
    await Note.deleteMany({ user: req.user._id });
    await User.findByIdAndDelete(req.user._id);

    return res.status(200).json({ message: "user account deleted successfully" });

  } catch (error) {
    next(error);
  }
};


export {
  registeruser,
  login,
  logout,
  createnotes,
  fetchallnotes,
  updatenotes,
  deletenotes,
  deleteuser,
  updatepassword,
  updateuser
};