const Bike = require("../models/Bike");

async function getBikes(req, res, next) {
  try {
    const bikes = await Bike.find();
    res.json(bikes);
  } catch (err) {
    next(err);
  }
}

async function createBike(req, res, next) {
  try {
    const bike = await Bike.create(req.body);
    res.status(201).json(bike);
  } catch (err) {
    next(err);
  }
}

module.exports = { getBikes, createBike };
