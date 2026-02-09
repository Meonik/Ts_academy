require("dotenv").config()
const connectToDb = require("./dataBase/db")
const express = require("express");
const authRouter  = require("./routes/auth.routes")
const productRouter = require("./routes/product.routes")
const todoRouter = require("./routes/todo.routes")
const app = express();

//Middlewares
app.use(express.json());

connectToDb()

app.use("/auth", authRouter);
app.use("/products", productRouter);
app.use("/todo", todoRouter)
app.get("/", (req, res)=>{
  res.send("Welcome to the Home Page.\nPlease signup to continue");
})


const PORT = process.env.PORT
app.listen(PORT, ()=>{console.log(`server listening at port ${PORT}...`)})