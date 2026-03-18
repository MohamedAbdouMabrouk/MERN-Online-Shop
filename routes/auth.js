const express = require("express");
const { check, body } = require("express-validator");
const User = require("../models/user");

const authController = require("../controllers/auth");

const router = express.Router();

router.get("/login", authController.getLogin);

router.get("/signup", authController.getSignup);

router.post(
  "/login",
  [
    body("email")
      .isEmail()
      .withMessage("Please Enter A valied Email")
      .custom((value, { req }) => {
        return User.findOne({ email: value }).then((user) => {
          if (!user) {
            return Promise.reject("This Email doen't Exict");
          }
        });
      })
      .normalizeEmail(),
    body(
      "password",
      "Please Enter A password that at least 5 charahter Long and Alphanumeric",
    )
      .isLength({ min: 5 })
      .isAlphanumeric()
      .trim(),
  ],
  authController.postLogin,
);

router.post(
  "/signup",
  [
    check("email")
      .isEmail()
      .withMessage("Please enter a valied Email")
      .custom((value, { req }) => {
        return User.findOne({ email: value }).then((user) => {
          if (user) {
            return Promise.reject("This Email Already Exict");
          }
        });
      })
      .normalizeEmail(),
    body(
      "password",
      "Please Enter A password that at least 5 charahter Long and Alphanumeric",
    )
      .isLength({ min: 5 })
      .isAlphanumeric()
      .trim(),
    body("confirmPassword")
      .custom((value, { req }) => {
        if (value !== req.body.password) {
          throw new Error("Passwords Have to Match");
        }
        return true;
      })
      .trim(),
  ],
  authController.postSignup,
);

router.post("/logout", authController.postLogout);

router.get("/reset", authController.getReset);

router.post("/reset", authController.postRest);

router.get("/reset/:token", authController.getResetPassword);

router.post("/new-password", authController.postResetPassword);

module.exports = router;
