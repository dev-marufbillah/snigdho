import mongoose from "mongoose";
import fs from "fs";
const uri=fs.readFileSync(".env.local","utf8").match(/MONGODB_URI=(.+)/)[1].trim().replace(/^"|"$/g,"");
await mongoose.connect(uri);
const db=mongoose.connection.db;
console.log(JSON.stringify(await db.collection("products").findOne({slug:"cashmere-blend-scarf"},{projection:{stock:1,sizes:1,variants:1}})));
await mongoose.disconnect();
