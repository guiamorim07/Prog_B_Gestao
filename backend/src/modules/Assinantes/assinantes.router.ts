import { Router } from 'express';
import {
  criarAssinante,
  listarTodosAssinantes,
  listarAssinantes,
  deletarAssinante,
} from './assinantes.controller.js';

const router = Router();

router.post('/assinantes', criarAssinante);
router.get('/assinantes/todos', listarTodosAssinantes);
router.get('/assinantes', listarAssinantes);
router.delete('/assinantes/:id', deletarAssinante);

export default router;