const { validationResult } = require("express-validator");
const fs = require("fs");

const fileHelper = require("../util/file");
const Product = require("../models/product");
const product = require("../models/product");

const ITEMS_PER_PAGE = 2;

exports.getAddProduct = (req, res, next) => {
  const message = req.flash("error");
  res.render("admin/edit-product", {
    pageTitle: "Add Product",
    path: "/admin/add-product",
    editing: false,
    flashMessage: message.length ? message : "",
    oldInput: {
      title: "",
      price: "",
      description: "",
    },
    validationResult: validationResult(req).array(),
  });
};

exports.postAddProduct = (req, res, next) => {
  const title = req.body.title;
  const image = req.file;
  const price = req.body.price;
  const description = req.body.description;
  console.log(image);
  if (!image) {
    return res.status(422).render("admin/edit-product", {
      pageTitle: "Add Product",
      path: "/admin/add-product",
      editing: false,
      flashMessage: "Attached file is not an image.",
      oldInput: {
        title: req.body.title,
        price: req.body.price,
        description: req.body.description,
      },
      validationResult: [],
    });
  }
  const imageUrl = image.path;

  const errors = validationResult(req).array();
  if (errors.length) {
    fileHelper.deleteFile(imageUrl);
    console.log(errors);
    return res.status(422).render("admin/edit-product", {
      pageTitle: "Add Product",
      path: "/admin/add-product",
      editing: false,
      flashMessage: errors[0].msg,
      oldInput: {
        title: req.body.title,
        price: req.body.price,
        description: req.body.description,
      },
      validationResult: errors,
    });
  }

  const product = new Product({
    title: title,
    price: price,
    description: description,
    imageUrl: imageUrl,
    userId: req.user,
  });
  product
    .save()
    .then((result) => {
      // console.log(result);
      console.log("Created Product");
      return res.redirect("/admin/products");
    })
    .catch((err) => {
      console.log("Error PostAddProduct: " + err);
      const error = new Error(err);
      error.httpStatusCode = 500;
      return next(error);
    });
};

exports.getEditProduct = (req, res, next) => {
  const editMode = req.query.edit;
  if (!editMode) {
    return res.redirect("/");
  }
  const message = req.flash("error");
  const prodId = req.params.productId;
  Product.findOne({ _id: prodId, userId: req.user })
    .then((product) => {
      if (!product) {
        return res.redirect("/");
      }
      res.render("admin/edit-product", {
        pageTitle: "Edit Product",
        path: "/admin/edit-product",
        editing: editMode,
        product: product,
        flashMessage: message.length ? message : "",
        oldInput: {
          title: "",
          price: "",
          description: "",
        },
        validationResult: validationResult(req).array(),
      });
    })
    .catch((err) => {
      const error = new Error(err);
      error.httpStatusCode = 500;
      return next(error);
    });
};

exports.postEditProduct = (req, res, next) => {
  const prodId = req.body.productId;
  const updatedTitle = req.body.title;
  const updatedPrice = req.body.price;
  const updatedImageUrl = req.file;
  const updatedDesc = req.body.description;

  const errors = validationResult(req).array();
  if (errors.length) {
    console.log(errors);
    return res.status(422).redirect(`/admin/edit-product/${prodId}?edit=true`);
  }

  Product.findOne({ _id: prodId, userId: req.user })
    .then((product) => {
      if (!product) {
        res.redirect("/");
      }
      product.title = updatedTitle;
      product.price = updatedPrice;
      product.description = updatedDesc;
      if (updatedImageUrl) {
        fileHelper.deleteFile(product.imageUrl);
        product.imageUrl = updatedImageUrl.path;
      }
      return product.save();
    })
    .then((result) => {
      console.log("UPDATED PRODUCT!");
      res.redirect("/admin/products");
    })
    .catch((err) => {
      const error = new Error(err);
      error.httpStatusCode = 500;
      return next(error);
    });
};

exports.getProducts = (req, res, next) => {
  const page = req.query.page || 1;
  let MAX_N_OF_PAGES;
  Product.find({ userId: req.user })
    .countDocuments()
    .then((numberOfProducts) => {
      MAX_N_OF_PAGES = Math.ceil(numberOfProducts / ITEMS_PER_PAGE);
      return Product.find({ userId: req.user })
        .skip((page - 1) * ITEMS_PER_PAGE)
        .limit(ITEMS_PER_PAGE);
    })
    .then((products) => {
      console.log(products);
      res.render("admin/products", {
        prods: products,
        pageTitle: "Admin Products",
        path: "/admin/products",
        page: page,
        hasNextPage: page < MAX_N_OF_PAGES,
        hasPreviousPage: page > 1,
        nextPage: parseInt(page) + 1,
        previousPage: parseInt(page) - 1,
        lastPage: MAX_N_OF_PAGES,
      });
    })
    .catch((err) => {
      const error = new Error(err);
      error.httpStatusCode = 500;
      return next(error);
    });
};

exports.deleteProduct = (req, res, next) => {
  const prodId = req.params.productId;
  Product.findById(prodId)
    .then((product) => {
      if (!product) {
        next(new Error("Product not found"));
      }
      fileHelper.deleteFile(product.imageUrl);
      return Product.findOneAndDelete({ _id: prodId, userId: req.user });
    })
    .then(() => {
      console.log("DESTROYED PRODUCT");
      res.status(200).json({
        message: "Succesful!",
      });
    })
    .catch((err) => {
      res.status(500).json({
        message: "failed!",
      });
    });
};
