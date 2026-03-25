const path = require("path");
const { body } = require("express-validator");
const express = require("express");

const adminController = require("../controllers/admin");
const isAuth = require("../middleware/is-auth");

const router = express.Router();

// /admin/add-product => GET
router.get("/add-product", isAuth, adminController.getAddProduct);

// /admin/products => GET
router.get("/products", isAuth, adminController.getProducts);

// /admin/add-product => POST
router.post(
  "/add-product",
  isAuth,
  [
    body("title", "Please enter A valid and at least 3 character long title")
      .isAlphanumeric()
      .isLength({ min: 3, max: 50 }),
    body("price")
      .isNumeric()
      .isFloat()
      .withMessage("please Enter A valied numeric price"),
    body("description", "Please enter A valid and at least 5 character long description").isAlphanumeric('en-US', {ignore: ' '}).isLength({ min: 5, max: 200 }),
  ],
  adminController.postAddProduct,
);

router.get("/edit-product/:productId", isAuth, adminController.getEditProduct);

router.post(
  "/edit-product",
  isAuth,
  [
    body("title", "Please enter A valid and at least 3 character long title")
      .isAlphanumeric()
      .isLength({ min: 3, max: 50 }),
    body("price")
      .isNumeric()
      .isFloat()
      .withMessage("please Enter A valied numeric price"),
    body("description", "Please enter a valid and at least 5 char long description").isAlphanumeric('en-US', {ignore: ' '}).isLength({ min: 5, max: 200 }),
  ],
  adminController.postEditProduct,
);

router.delete("/product/:productId", isAuth, adminController.deleteProduct);

module.exports = router;
