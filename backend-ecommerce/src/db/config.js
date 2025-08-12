import mongoose from 'mongoose';

import dotenv from 'dotenv';
dotenv.config()
import express from "express";

// Baaki sab imports (cors, routes, middlewares, etc.) yahan rakh do...

const app = express()
//const connectionString = 'mongodb://codewithusman1815:usman1815@mern-e.lzddj.mongodb.net/MERN-E?retryWrites=true&w=majority';
const connectionString = 'mongodb://codewithusman1815:usman1815@mern-e-shard-00-00.lzddj.mongodb.net:27017,mern-e-shard-00-01.lzddj.mongodb.net:27017,mern-e-shard-00-02.lzddj.mongodb.net:27017/?replicaSet=atlas-agbxv1-shard-0&ssl=true&authSource=admin&retryWrites=true&w=majority&appName=Mern-E';
//const connectionString = process.env.DB_URL;
mongoose.connect(connectionString, {
  dbName: 'MERN-E',
})
.then(() => {
  console.log('✅ Database connected successfully');
  
})
.catch((error) => console.log('Database connection erro:', error));

