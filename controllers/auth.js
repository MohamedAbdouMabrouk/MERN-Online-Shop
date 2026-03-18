const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const { BrevoClient } = require("@getbrevo/brevo");
const nodemailer = require("nodemailer");
const { validationResult } = require("express-validator");

const transporter = nodemailer.createTransport({
  host: "smtp-relay.brevo.com",
  port: 587,
  secure: false,
  auth: {
    user: "a42078001@smtp-brevo.com",
    pass: process.env.SMTP_KEY,
  },
});

const User = require("../models/user");

exports.getLogin = (req, res, next) => {
  const message = req.flash("error");
  res.render("auth/login", {
    path: "/login",
    pageTitle: "Login",
    flashMessage: message.length ? message : 0,
    oldOutput: {
      email: "",
      password: "",
    },
    validationResult: validationResult(req).array(),
  });
};

exports.getSignup = (req, res, next) => {
  const message = req.flash("error");
  res.render("auth/signup", {
    path: "/signup",
    pageTitle: "Signup",
    flashMessage: message.length ? message : 0,
    oldOutput: {
      email: "",
      password: "",
      confirmPassword: "",
    },
    validationResult: validationResult(req).array(),
  });
};

exports.postLogin = (req, res, next) => {
  const email = req.body.email;
  const password = req.body.password;
  const errors = validationResult(req);
  console.log(errors.array());
  if (!errors.isEmpty()) {
    return res.status(422).render("auth/login", {
      path: "/login",
      pageTitle: "login",
      flashMessage: errors.array()[0].msg,
      oldOutput: {
        email: req.body.email,
        password: req.body.password,
      },
      validationResult: errors.array(),
    });
  }
  let userFound;
  User.findOne({ email: email })
    .then((user) => {
      userFound = user;
      return bcrypt.compare(password, user.password);
    })
    .then((doMatch) => {
      if (doMatch) {
        req.session.isLoggedIn = true;
        req.session.user = userFound._id.toString();
        return req.session.save((err) => {
          console.log(err);
          res.redirect("/");
        });
      }
      req.flash("error", "Invalid Password");
      return res.redirect("/login");
    })
    .catch((err) => {
      const error = new Error(err);
      error.httpStatusCode = 500;
      return next(error);
    });
};

exports.postSignup = (req, res, next) => {
  const email = req.body.email;
  const password = req.body.password;
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).render("auth/signup", {
      path: "/signup",
      pageTitle: "Signup",
      flashMessage: errors.array()[0].msg,
      oldOutput: {
        email: req.body.email,
        password: req.body.password,
        confirmPassword: req.body.confirmPassword,
      },
      validationResult: errors.array(),
    });
  }
  return bcrypt
    .hash(password, 12)
    .then((hashedPassword) => {
      const user = new User({
        email: email,
        password: hashedPassword,
        cart: { item: [] },
      });
      return user.save();
    })
    .then(() => {
      res.redirect("/login");
      transporter.sendMail({
        from: process.env.EMAIL,
        to: email,
        subject: "Welcome to Our Website",
        text: "Thank you for signing up!",
      });
    })
    .catch((err) => {
      const error = new Error(err);
      error.httpStatusCode = 500;
      return next(error);
    });
};

exports.postLogout = (req, res, next) => {
  req.session.destroy((err) => {
    console.log(err);
    res.redirect("/");
  });
};

exports.getReset = (req, res, next) => {
  const message = req.flash("error");
  res.render("auth/reset", {
    path: "/reset",
    pageTitle: "reset",
    flashMessage: message.length ? message : 0,
  });
};

exports.postRest = (req, res, next) => {
  crypto.randomBytes(12, (err, buffer) => {
    if (err) {
      console.log(err);
      res.redirect("/reset");
    }
    const token = buffer.toString("hex");
    User.findOne({ email: req.body.email })
      .then((user) => {
        if (!user) {
          req.flash("error", "This email address doesn't exist");
          return res.redirect("/reset");
        }
        user.resetToken = token;
        user.resetTokenExpiration = Date.now() + 3600000;
        user.save();
        res.redirect("/login");
        return transporter
          .sendMail({
            from: "mnt2lyfy@gmail.com",
            to: req.body.email,
            subject: "Password Reset",
            html: `
              <h1>If you requested a password reset</h1>
              <p>Here is your reset <a href='http://localhost:3000/reset/${token}'>link</a> to set a new password</p>
              `,
          })
          .catch((err) => {
            console.log(err);
          });
      })
      .catch((err) => {
        const error = new Error(err);
        error.httpStatusCode = 500;
        return next(error);
      });
  });
};

exports.getResetPassword = (req, res, next) => {
  User.findOne({
    resetToken: req.params.token,
    resetTokenExpiration: { $gt: Date.now() },
  })
    .then((user) => {
      if (!user) {
        return res.redirect("/login");
      }
      const message = req.flash("error");
      res.render("auth/reset-password", {
        path: "/login",
        pageTitle: "Login",
        userId: user._id.toString(),
        token: req.params.token,
        flashMessage: message.length ? message : 0,
      });
    })
    .catch((err) => {
      const error = new Error(err);
      error.httpStatusCode = 500;
      return next(error);
    });
};

exports.postResetPassword = (req, res, next) => {
  let resetUser;
  User.findOne({
    _id: req.body.userId,
    resetToken: req.body.token,
    resetTokenExpiration: { $gt: Date.now() },
  })
    .then((user) => {
      if (!user) {
        console.log(user);
      }
      resetUser = user;
      return bcrypt.hash(req.body.password, 12);
    })
    .then((hashedPassword) => {
      resetUser.password = hashedPassword;
      resetUser.resetToken = undefined;
      resetUser.resetTokenExpiration = undefined;
      resetUser.save();
    })
    .then((result) => {
      res.redirect("/login");
    })
    .catch((err) => {
      const error = new Error(err);
      error.httpStatusCode = 500;
      return next(error);
    });
};
