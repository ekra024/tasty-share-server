require("dotenv").config({quiet: true});
const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const cookieParser = require('cookie-parser');
const app = express();
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
const port = process.env.PORT || 5000;



app.use(cors({
  origin:[
    'http://localhost:5173',
     'https://tasty-share.web.app',
     'https://tasty-share.firebaseapp.com/',

  ],
  credentials: true
}));
app.use(express.json());
app.use(cookieParser());

const verifyToken = (req, res, next) => {
  const token = req?.cookies?.token;
  console.log(token);

  if(!token) {
    return res.status(401).send({message: "Unauthorized access"});
  }
  jwt.verify(token, process.env.ACCESS_TOKEN, (err, decoded) => {
    if(err) {
      return res.status(401).send({message: "Unauthorized accesss"});
    }
    req.user = decoded;
    next();
  })
}



const uri =`mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.ps6f07s.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;

// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  }
});

async function run() {
  try {
    // Connect the client to the server	(optional starting in v4.7)
    //await client.connect();

    const foodsCollection = client.db("foodProject").collection("foods");
    const requestsCollection = client.db("foodProject").collection("requests");

    app.post('/jwt',(req, res) => {
      const user = req.body;
      const token = jwt.sign(user, process.env.ACCESS_TOKEN,{expiresIn:'5d' } )

      res.cookie('token', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: process.env.NODE_ENV === "production" ? "none":"strict",
      } )
      .send({sucess: true})
    })

    app.get('/foods/:id', async(req, res) => {
      const id = req.params.id;
      const query = {_id : new ObjectId(id)};
      const result = await foodsCollection.findOne(query);
      res.send(result);
    })

    app.get('/foods', async(req, res) => {
      const search = req.query.search||"";

      const email = req.query.email;
      let query = {};
      if(email){
        query = {donator_email:email};
      }

      if(search) {
        query.name = {$regex : search, $options:"i"};
      }
      
      const result = await foodsCollection.find(query).sort({quantity: -1}).toArray();



      res.send(result);
      
    })

    app.put('/foods/:id', async(req, res) => {
      const id = req.params.id;
      const filter = {_id: new ObjectId(id)};
      const options = {upsert: true};
      const updateData = req.body;
      const updatedFood = {
        $set:{
          name : updateData.name,
          photo: updateData.photo,
          quantity: updateData.quantity,
        }
      }

      const result = await foodsCollection.updateOne(filter, updatedFood, options);

      res.send(result);

    })

    app.patch('/foods/:id', async(req, res) => {
      const id = req.params.id;
      const filter = {_id: new ObjectId(id)};
      const options = {upsert: true};
      const updateData = req.body;
      const updatedRequest = {
        $set: {
          status: updateData.status,
        }
      }

      const result = await foodsCollection.updateOne(filter, updatedRequest, options);

      res.send(result);

    })

    app.post('/requests', async(req, res) => {
      const newRequest = req.body;
      const result = await requestsCollection.insertOne(newRequest);
      res.send(result);
    })

    app.get('/requests', verifyToken, async(req, res) => {
      const email = req.query.email;
      if(req.user.email !== email) {
        return res.status(403).send({message: 'forbidden access'});
      }

      let query ={};
      if(email) {
        query = {userEmail: email}
      }
      const result = await requestsCollection.find(query).toArray();
      res.send(result);
    })

    app.post('/foods', async(req, res) => {
      const newFood = req.body;
      newFood.quantity = Number(newFood.quantity);
      const result = await foodsCollection.insertOne(newFood);
      res.send(result);

    })

    app.delete('/foods/:id', async(req, res) => {
      const id = req.params.id;
      const query = {_id: new ObjectId(id)};
      const result = await foodsCollection.deleteOne(query);
      res.send(result);
    })

    // Send a ping to confirm a successful connection
    //await client.db("admin").command({ ping: 1 });
    console.log("Pinged your deployment. You successfully connected to MongoDB!");
  } finally {
    // Ensures that the client will close when you finish/error
    //await client.close();
  }
}
run().catch(console.dir);


app.get("/", (req, res) => {
  res.send("Delicious Foods are Here")
})

app.listen(port, () => {
  console.log(`Server Running on port: ${port}`);
})
