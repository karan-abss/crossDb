require("dotenv").config();
const mongoose = require("mongoose");

const start = async () => {
  try {
    // Main connection

    const conn = await mongoose.connect(process.env.MONGO_URI);

    const federatedDb = conn.connection.useDb("VirtualDatabase0");

    console.log("Mongo Connected");

    // Separate DB connections
    const booksDb = conn.connection.useDb("books");
    const crmDb = conn.connection.useDb("books-crm");

    console.log("Books DB:", booksDb.name);
    console.log("CRM DB:", crmDb.name);

    // =========================
    // SCHEMAS
    // =========================

    const invoiceSchema = new mongoose.Schema({
      customerName: String,
      items: [
        {
          itemId: mongoose.Schema.Types.ObjectId,
          quantity: Number,
          amount: Number,
        },
      ],
    });

    const itemSchema = new mongoose.Schema({
      name: String,
      itemGroup: mongoose.Schema.Types.ObjectId,
    });

    const itemGroupSchema = new mongoose.Schema({
      name: String,
    });

    // =========================
    // MODELS
    // =========================

    const Invoice = booksDb.model("Invoice", invoiceSchema, "invoices");

    const Item = crmDb.model("Item", itemSchema, "items");

    const ItemGroup = crmDb.model("ItemGroup", itemGroupSchema, "itemgroups");

    // =========================
    // CLEAN DATABASE
    // =========================

    // await Invoice.deleteMany({});
    // await Item.deleteMany({});
    // await ItemGroup.deleteMany({});

    // console.log("Old data deleted");

    // // =========================
    // // INSERT DATA
    // // =========================

    // const groupNames = [
    //   "Electronics",
    //   "Accessories",
    //   "Office Devices",
    //   "Audio Products",
    //   "Mobile Devices",
    //   "Computer Parts",
    //   "Networking",
    //   "Gaming",
    //   "Photography",
    //   "Storage Devices",
    // ];

    // const itemNames = [
    //   "Laptop",
    //   "Keyboard",
    //   "Mouse",
    //   "Monitor",
    //   "Printer",
    //   "Scanner",
    //   "Speaker",
    //   "Tablet",
    //   "Mobile",
    //   "Camera",
    // ];

    // const createdGroups = [];
    // const createdItems = [];

    // // Create 10 Groups
    // for (const groupName of groupNames) {
    //   const group = await ItemGroup.create({
    //     name: groupName,
    //   });

    //   createdGroups.push(group);

    //   console.log("Group Created:", group._id);
    // }

    // // Create 10 Items
    // for (let i = 0; i < itemNames.length; i++) {
    //   const item = await Item.create({
    //     name: itemNames[i],
    //     itemGroup: createdGroups[i]._id,
    //   });

    //   createdItems.push(item);

    //   console.log("Item Created:", item._id);
    // }

    // // Create 10 Invoices
    // const invoices = createdItems.map((item, index) => ({
    //   customerName: `Customer ${index + 1}`,
    //   items: [
    //     {
    //       itemId: item._id,
    //       quantity: (index + 1) * 2,
    //       amount: (index + 1) * 1000,
    //     },
    //   ],
    // }));

    // await Invoice.insertMany(invoices);

    // console.log("10 Groups, 10 Items, and 10 Invoices Created");
    // =========================
    // TEST 1
    // NORMAL FIND
    // =========================

    const invoices = await Invoice.find();

    console.log("\n========== NORMAL FIND ==========");
    //console.log(JSON.stringify(invoices, null, 2));

    //const mongoose = require("mongoose");

    //console.log(JSON.stringify(test, null, 2));

    // =========================
    // TEST 2
    // CROSS DB LOOKUP
    // =========================
    const result = await federatedDb
      .collection("invoices")
      .aggregate([
        {
          $unwind: "$items",
        },

        {
          $lookup: {
            from: "items",
            localField: "items.itemId",
            foreignField: "_id",
            as: "itemDoc",
          },
        },

        {
          $unwind: {
            path: "$itemDoc",
            preserveNullAndEmptyArrays: true,
          },
        },

        {
          $addFields: {
            itemGroupObjectId: {
              $toObjectId: "$itemDoc.itemGroup",
            },
          },
        },

        {
          $lookup: {
            from: "itemgroups",
            localField: "itemGroupObjectId",
            foreignField: "_id",
            as: "groupDoc",
          },
        },

        {
          $unwind: {
            path: "$groupDoc",
            preserveNullAndEmptyArrays: true,
          },
        },

        {
          $project: {
            customerName: 1,
            itemName: "$itemDoc.name",
            itemGroupName: "$groupDoc.name",
            items: 1,
          },
        },
      ])
      .toArray();

    console.log(result);

    process.exit(0);
  } catch (err) {
    console.error(err);
  }
};

start();
