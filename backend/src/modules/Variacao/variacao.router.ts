import { Router } from "express";
import * as controller from "./variacao.controller.js";

const router = Router();

router.post("/produtos/:produtoId/variacoes", controller.criarVariacao);
router.get("/variacoes/todas", controller.listarTodasVariacao);
router.get("/variacoes", controller.listarVariacao);
router.patch("/variacoes/:id", controller.atualizarVariacao);
router.delete("/variacoes/:id", controller.deletarVariacao);

export default router;