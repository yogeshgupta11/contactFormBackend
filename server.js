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

// SearchApi

app.get("/search", async (request, response) => {
  try {
    const search = request.query.search || "";
    const pool = await ConnectionPromsie;
    const result = await pool
      .request()
      .input("search", mssql.VarChar(100), search)
      .execute("SearchPatient");
    response.set("Cache-Control", "no-store");
    response.status(200).json(result.recordset);
  } catch (error) {
    console.log("Search api error", error.message);
    response.status(500).json({
      message: "Failed to fetch searchPatients",
      error: error.message,
    });
  }
});

// RENDERAPI
app.get("/RENDER", async (request, response) => {
  try {
    let {
      sortColumn = "patientid",
      sortOrder = "ASC",
      pageNumber = 1,
      pageSize = 10,
    } = request.query;

    let allowedColumns = [
      "patientid",
      "Name",
      "phoneNumber",
      "email",
      "age",
      "gender",
    ];

    if (!allowedColumns.includes(sortColumn)) {
      return response.status(400).json({
        message: "Invalid sorting column",
      });
    }

    if (!["ASC", "DESC"].includes(sortOrder)) {
      return response.status(400).json({
        message: "Invalid sorting order",
      });
    }

    const pool = await ConnectionPromsie;

    const result = await pool
      .request()
      .input("SortColumn", mssql.VarChar, sortColumn)
      .input("SortOrder", mssql.VarChar, sortOrder)
      .input("PageNumber", mssql.Int, Number(pageNumber))
      .input("PageSize", mssql.Int, Number(pageSize))
      .execute("GetAlldata");

    response.set("Cache-Control", "no-store");

    response.status(200).json({
      data: result.recordset,
      totalRecords: result.recordset[0]?.TotalRecords || 0,
    });
  } catch (error) {
    console.log(error.message);

    response.status(500).json({
      message: "Failed to fetch Contacts",
    });
  }
});
// RENDER EDITAPI

app.get("/PATIENT/:id", async (request, response) => {
  try {
    const pool = await ConnectionPromsie;
    const id = Number(request.params.id);

    const result = await pool
      .request()
      .input("patientid", mssql.Int, id)
      .execute("GetPatientByID");
    if (result.recordset.length === 0) {
      return response.status(404).json({
        message: "Patient not found",
      });
    }
    response.set("Cache-Control", "no-store");
    response.status(200).json(result.recordset);
  } catch (error) {
    console.log(error.message);
    response.status(500).json({
      message: "Failed to render data by id",
    });
  }
});

// RENDER ADDRESS BY ID

app.get("/PATIENT/:id/ADDRESS", async (request, response) => {
  try {
    const pool = await ConnectionPromsie;
    const id = Number(request.params.id);

    const result = await pool
      .request()
      .input("patientid", mssql.Int, id)
      .execute("GetAddressByID");

    response.set("Cache-Control", "no-store");
    if (result.recordset.length === 0) {
      return response.status(200).json({
        message: "No addresses saved for this patient",
        data: [],
      });
    }
    response.status(200).json({
      message: "Addresses fetched successfully",
      data: result.recordset,
    });
  } catch (error) {
    console.log(error.message);
    response.status(500).json({
      message: "Failed to render data by id",
    });
  }
});

// INSERTAPI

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
      .input("gender", mssql.VarChar(100), gender)
      .execute("insertRecord");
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

// insert api for  address
app.post("/insertAddress", async (request, response) => {
  try {
    let { address, city, state, patientid } = request.body;

    let pool = await ConnectionPromsie;

    await pool
      .request()
      .input("Address", mssql.VarChar(200), address)
      .input("City", mssql.VarChar(100), city)
      .input("State", mssql.VarChar(100), state)
      .input("patientid", mssql.Int, Number(patientid))
      .execute("insertAddress");

    response.status(201).json({
      message: "Address added successfully",
    });
  } catch (error) {
    console.log("Post API error:", error);

    response.status(500).json({
      message: "Failed to insert address",
      error: error.message,
    });
  }
});
// UPDATEAPI

app.put("/Update/:id", async (request, response) => {
  try {
    let patientid = Number(request.params.id);
    let { Name, phoneNumber, email, age, gender } = request.body;
    let pool = await ConnectionPromsie;

    let result = await pool
      .request()
      .input("patientid", mssql.Int, patientid)
      .input("Name", mssql.VarChar(100), Name)
      .input("phoneNumber", mssql.VarChar(10), phoneNumber)
      .input("email", mssql.VarChar(100), email)
      .input("age", mssql.Int, age)
      .input("gender", mssql.VarChar(100), gender)
      .execute("updateRecord");
    if (result.rowsAffected[0] === 0) {
      return response.status(404).json({
        message: "Patient not found",
      });
    }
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

// getapi FOR edit  ADDRESS

app.get("/ADDRESS/:id", async (request, response) => {
  try {
    let AddressID = Number(request.params.id);
    let pool = await ConnectionPromsie;

    let result = await pool
      .request()
      .input("AddressID", mssql.Int, AddressID)
      .execute("getEditAddressByID");

    response.set("Cache-Control", "no-store");
    if (result.recordset.length === 0) {
      return response.status(404).json({
        message: "Address not found",
      });
    }

    response.status(200).json(result.recordset[0]);
  } catch (error) {
    console.log(error.message);
    response.status(500).json({
      message: "Failed to fetch address",
    });
  }
});

// put api for address
app.put("/UpdateAddress/:id", async (request, response) => {
  try {
    let AddressID = Number(request.params.id);
    let { address, city, state } = request.body;

    let pool = await ConnectionPromsie;

    let result = await pool
      .request()
      .input("AddressID", mssql.Int, AddressID)
      .input("Address", mssql.VarChar(200), address)
      .input("City", mssql.VarChar(100), city)
      .input("State", mssql.VarChar(100), state)
      .execute("updateAddress");

    if (result.rowsAffected[0] === 0) {
      return response.status(404).json({
        message: "Address not found",
      });
    }

    response.status(200).json({
      message: "Address updated successfully",
    });
  } catch (error) {
    console.log("Update Address API error:", error);

    response.status(500).json({
      message: "Failed to update address",
      error: error.message,
    });
  }
});
// DELETEAPI

app.delete("/Delete/:id", async (request, response) => {
  try {
    let patientID = Number(request.params.id);
    let pool = await ConnectionPromsie;
    let result = await pool
      .request()
      .input("patientID", mssql.Int, patientID)
      .execute("deleteRecord");

    if (result.rowsAffected[1] === 0) {
      return response.status(404).json({
        message: "Patient not found",
      });
    }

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

// DELETEAPI for address

app.delete("/DeleteAddress/:id", async (request, response) => {
  try {
    let AddressID = Number(request.params.id);
    let pool = await ConnectionPromsie;
    let result = await pool
      .request()
      .input("AddressID", mssql.Int, AddressID)
      .execute("deleteAddress");

    if (result.rowsAffected[0] === 0) {
      return response.status(404).json({
        message: "Address not found",
      });
    }

    response.status(200).json({
      message: "Address deleted successfully",
    });
  } catch (error) {
    response.status(500).json({
      message: "Failed to delete Address",
      error: error.message,
    });
  }
});

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
  console.log("I AM RUNNING THE CONTACT FORM BACKEND");
});
