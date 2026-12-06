import express from "express";
import cors from "cors";
import mssql from "mssql";
import "dotenv/config";
const PORT = 5000;

const app = express();
const dbconfig = {
  user: process.env.DB_USER,
  server: process.env.DB_SERVER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_DATABASE,

  options: {
    encrypt: false,
    trustServerCertificate: true,
  },
};

const ConnectionPromsie = mssql.connect(dbconfig);

ConnectionPromsie.then(() => {
  console.log("Sql server has been connected succesfully");
}).catch((error) => {
  console.log("failed to connect sql server ");
  console.log(error.message);
});

app.use(cors());
app.use(express.json());

// TESTAPI
app.get("/api/contat-form", (req, res) => {
  res.send("backend server is running");
});

app.get("/RENDER", async (request, response) => {
  try {
    const pool = await ConnectionPromsie; // waiting for connectionPromise to be ready.
    const result = await pool.request().query("select* from PATIENTS"); // send reuest with pool and in request a query.

    response.status(200).json(result.recordset);
  } catch (error) {
    console.log(error.message);
    response.status(500).json({
      message: "Faialed to fetch Contacts",
    });
  }
});
app.post("/insert", async (request, response) => {
  try {
    let { Name, phoneNumber, email, age, gender } = request.body;
    let pool = await ConnectionPromsie;

    await pool
      .request()
      .input("Name", mssql.VarChar(100), Name)
      .input("phoneNumber", mssql.VarChar(100), phoneNumber)
      .input("email", mssql.VarChar(100), email)
      .input("age", mssql.Int, Number(age))
      .input("gender", mssql.VarChar(100), gender).query(`
        INSERT INTO PATIENTS( Name, phoneNumber, email, age, gender)
        values( @Name, @phoneNumber, @email, @age, @gender)
      `);
    response.status(201).json({
      message: "Patients added succesfully",
    });
  } catch (error) {
    console.log("Post api error", error.message);
    response.status(500).json({
      message: "Failed  to inset patients",
      error: error.message,
    });
  }
});

app.put("/contact/:id", (request, response) => {});
app.delete("/contact/:id", (request, response) => {});

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
  console.log("I AM RUNNING THE CONTACT FORM BACKEND");
});
