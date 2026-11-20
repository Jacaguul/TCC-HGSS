import cors from "cors"
import express from "express"
import routes from "./routes/api.js" 

const app = express()

const corsOptions = {
  origin: ["http://localhost:3001"], // Permitir todas as origens
  methods: "GET,HEAD,PUT,PATCH,POST,DELETE", // Métodos permitidos
  preflightContinue: false,
  optionsSuccessStatus: 204
}

app.use(cors(corsOptions))
app.use(express.json())
app.use("/api", routes)








export default app

