import { Router } from 'express';
import archivoRoutes from './archivo.routes';

const router = Router();

router.use("/archivos", archivoRoutes);

export default router;