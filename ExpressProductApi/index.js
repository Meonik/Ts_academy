require("dotenv").config()
const jwt = require("jsonwebtoken");
const bcrypt = require("bcrypt");
const crypto = require("crypto");
const express = require("express");
const app = express();

app.use(express.json());

// In-memory storage
const users = [];
const activeTokens = [];

let products = [{ id: 1, name: "vivo", price: 600 }];
let currentId = 2;

// Helper: Generate Token
const generateToken = (userId) => {
  const random = crypto.randomBytes(16).toString("hex");
  return jwt.sign(
    { userId, random },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES}
  );
};

// Middleware: Authenticate
const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader)
    return res.status(401).json({ message: "No token provided" });

  const token = authHeader.split(" ")[1];
  if (!activeTokens.includes(token))
    return res.status(401).json({ message: "Invalid token" });

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch {
    res.status(401).json({ message: "Token expired or invalid" });
  }
};

// Middleware: Admin Only
const authorizeAdmin = (req, res, next) => {
  const user = users.find(u => u.id === req.user.userId);
  if (!user || user.role !== "admin")
    return res.status(403).json({ message: "Admin access required" });

  next();
};

// Auth Routes
// Signup
app.post("/auth/signup", async (req, res) => {
  if(!req.body) return res.status(400).json({message: "credentials required"})
  const { email, password, role } = req.body;

  if (!email || !password || !role)
    return res.status(400).json({ message: "All fields required" });

  const hashedPassword = await bcrypt.hash(password, 10);

  if (users.length > 0) {
    const emails = users.map(u => u.email)
    
    if (!(emails.includes(email))){
      users.push({
        id: users.length + 1,
        email,
        password: hashedPassword,
        role
      });
    }else{
      return res.json({message:"try other email or password"})
    }
  }else{
    users.push({
        id: users.length + 1,
        email,
        password: hashedPassword,
        role})
  }

  res.status(201).json({ message: "User registered successfully" });
});

// Signin
app.post("/auth/signin", async (req, res) => {
  const { email, password } = req.body;

  const user = users.find(u => u.email === email);
  if (!user)
    return res.status(401).json({ message: "Invalid credentials" });

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch)
    return res.status(401).json({ message: "Invalid credentials" });

  const token = generateToken(user.id);
  activeTokens.push(token);

  res.json({ token });
});

// Signout
app.post("/auth/signout", authenticate, (req, res) => {
  const token = req.headers.authorization.split(" ")[1];
  const index = activeTokens.indexOf(token);
  if (index > -1) activeTokens.splice(index, 1);

  res.json({ message: "Signed out successfully" });
});

//products
//Home
app.get("/", (req, res)=>{
  res.send("Welcome to the Home Page.")
})

// create product
app.post("/products", authenticate, authorizeAdmin, (req, res)=>{
  const body = req.body;

  const createProducts = ({name,price}) => {
    if (!name || !price) {
      return res.status(400).json({message: "Name and price are required"});
    }

    const product = {id: currentId++, name, price}
    products.push(product);
  }
  
  if (Array.isArray(body)){
    body.forEach(createProducts)  // allows your create multiple products in an array.
    res.status(201).json(products.filter((pr => body.map((p=> p.name)).includes(pr.name))));  
  }else{
    createProducts(body)
    res.status(201).json(products.filter(pr=> body.name === pr.name))
  }

  });
  



//Get all products
app.get('/products', authenticate, (req, res)=>{
  res.json(products);
})

//Get products by id
app.get('/products/:id', authenticate, (req, res)=>{
  const id = parseInt(req.params.id)
  const product = products.find(prod => prod.id === id);

  if (!products){
    return res.status(404).json({message: "Product not found!"})
  }

  res.json(product);

})


//Update Product
app.put('/products/:id', authenticate, authorizeAdmin, (req, res)=>{
  const id = parseInt(req.params.id)
  const {name, price} = req.body
  const product = products.find(prod => prod.id === id);
  
  console.log({name, price})
  if (!product){
    return res.status(404).json({message: "Product not found!"})
  }

  if (name) product.name = name 
  if (price) product.price = price
  
  res.json(products);

})

// Deleting a product
app.delete('/products/:id', authenticate, authorizeAdmin, (req, res)=>{
  const id = parseInt(req.params.id)
  const index = products.findIndex(prod => prod.id === id);

  if (index === -1) {
    return res.status(404).json({message: "Product not found"});
  }
  const deletedProduct = products.splice(index, 1)
  res.json(deletedProduct)

})

const PORT = process.env.PORT
app.listen(PORT, ()=>{console.log(`server listening at port ${PORT}...`)})