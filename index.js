const dns = require("node:dns");
dns.setServers(["8.8.8.8", "8.8.4.4"]);
// export dotenv and config;
const dotenv = require('dotenv');
dotenv.config();

// mongo client and uri;
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
const uri = process.env.MONGODB_URI;

// set express server app
const express = require('express')
const cors = require('cors');
const { createRemoteJWKSet, jwtVerify } = require("jose-cjs");
const app = express();

// Adds headers: Access-Control-Allow-Origin: *
app.use(cors())
app.use(express.json());

const port = process.env.PORT || 8800;



// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
    serverApi: {
        version: ServerApiVersion.v1,
        strict: true,
        deprecationErrors: true,
    }
});



// middleware;
const verifyToken = async (req, res, next) => {
    const authHeader = req?.headers.authorization;

     if (!authHeader) {
      return  res.status(401).json({ message: 'Unauthorized' })
    }

    const token = authHeader.split(' ')[1];
    if (!token) {
       return res.status(401).json({ message: 'Unauthorized' })
    }

    try {
        const JWKS = createRemoteJWKSet(
            new URL(`${process.env.CLIENT_URL}/api/auth/jwks`)
        )
        const { payload } = await jwtVerify(token, JWKS);

        console.log(payload)
        next()
    }
    catch (error) {
       return res.status(403).json({ message: 'Forbidden' })
    }

}

const run = async () => {
    try {
        // Connect the client to the server	(optional starting in v4.7)
        // await client.connect();

        const db = client.db('wanderlust');
        const destinationCollection = db.collection('destinations');
        const bookingCollection = db.collection('bookings');


        // get featured data;
        app.get('/featured', async(req, res) =>{
            const featuredData =await destinationCollection.find().limit(3).toArray();
            console.log('featured', featuredData)
            res.send(featuredData)
        })

        
        // post destination;
        app.post('/add-destination',verifyToken, async (req, res) => {
            const destinationData = req.body;
            const result = await destinationCollection.insertOne(destinationData);
            res.send(result);
            console.log(result)
        })


        // get destinations;
        app.get('/destinations', async (req, res) => {
            const result = await destinationCollection.find().toArray();
            res.send(result)

        })


        // get single data;
        app.get('/destinations/:id', verifyToken,
            async (req, res) => {
                const { id } = req.params;
                const query = {
                    _id: new ObjectId(id)
                }

                const result = await destinationCollection.findOne(query);
                res.send(result)
            })


        // patch data;
        app.patch('/destinations/:id', async (req, res) => {
            const id = req.params.id;
            const query = { _id: new ObjectId(id) };
            const updateDoc = req.body;

            const updateData = await destinationCollection.updateOne(query, { $set: updateDoc });
            res.send(updateData);
        })


        // delete data;
        app.delete('/destinations/:id', verifyToken, async (req, res) => {
            const { id } = req.params;
            const query = { _id: new ObjectId(id) };
            const result = await destinationCollection.deleteOne(query);
            res.send(result)
        })


        // post booking data in bookingCollection;
        app.post('/booking', async (req, res) => {
            const bookingData = req.body;
            const insertData = await bookingCollection.insertOne(bookingData);
            res.send(insertData)

        });



        // get booking data from db;
        app.get('/my-bookings/:userId', async (req, res) => {
            const { userId } = req.params;
            const result = await bookingCollection.find({ userId: userId }).toArray()
            res.send(result);

        })


        // delete booking data;
        app.delete('/my-bookings/:userId', async (req, res) => {
            const userId = req.params.userId;
            console.log('user id', userId, req.params)
            const deleteData = await bookingCollection.deleteOne({ _id: new ObjectId(userId) });
            res.send(deleteData)
        })

        // Send a ping to confirm a successful connection
        // await client.db("admin").command({ ping: 1 });
        console.log("Pinged your deployment. You successfully connected to MongoDB!");
    }

    finally {
        // Ensures that the client will close when you finish/error
        // await client.close();
    }
}



run().catch(console.dir)

app.get('/', (req, res) => {
    res.send('hello world!')
})


app.listen(port, () => {
    console.log(`server is running on ${port} port`)
})

