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
    const result = await pool
      .request()
      .query("select* from PATIENTS ORDER by patientid"); // send reuest with pool and in request a query.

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

app.put("/Update/:index", async (request, response) => {
  try {
    let index = Number(request.params.index);
    let { Name, phoneNumber, email, age, gender } = request.body;
    let pool = await ConnectionPromsie;

    let findPatient = await pool.request().input("index", mssql.Int, index)
      .query(`
    SELECT patientid from PATIENTS 
    ORDER by patientid 
    OFFSET @index ROWS
    FETCH NEXT 1 ROWS ONLY`);

    if (findPatient.recordset.length === 0) {
      return response.status(404).json({
        message: "Patient not found",
      });
    }

    let patientid = findPatient.recordset[0].patientid;

    await pool
      .request()
      .input("patientid", mssql.Int, patientid)
      .input("Name", mssql.VarChar(100), Name)
      .input("phoneNumber", mssql.VarChar(10), phoneNumber)
      .input("email", mssql.VarChar(100), email)
      .input("age", mssql.Int, age)
      .input("gender", mssql.VarChar(100), gender).query(`
       UPDATE PATIENTS
       SET Name = @Name,
           phoneNumber = @phoneNumber,
           email = @email,
           age = @age,
           gender = @gender 
           WHERE patientid = @patientid 
      `);
    response.status(200).json({
      message: "patients updated succesfully",
    });
  } catch (error) {
    response.status(500).json({
      message: "Failed to update patient",
      error: error.message,
    });
  }
});

app.delete("/Delete/:index", async (request, response) => {
  try {
    let index = Number(request.params.index);

    let pool = await ConnectionPromsie;

    let findPatient = await pool.request()
      .input("index", mssql.Int, index)
      .query(`
        SELECT patientid
        FROM PATIENTS
        ORDER BY patientid
        OFFSET @index ROWS
        FETCH NEXT 1 ROWS ONLY
      `);

    if (findPatient.recordset.length === 0) {
      return response.status(404).json({
        message: "Patient not found",
      });
    }

    let patientid = findPatient.recordset[0].patientid;

    await pool.request()
      .input("patientid", mssql.Int, patientid)
      .query(`
        DELETE FROM PATIENTS
        WHERE patientid = @patientid
      `);

    response.status(200).json({
      message: "Patient deleted successfully",
    });

  } catch (error) {
    response.status(500).json({
      message: "Failed to delete patient",
      error: error.message,
    });
  }
});

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
  console.log("I AM RUNNING THE CONTACT FORM BACKEND");
});
