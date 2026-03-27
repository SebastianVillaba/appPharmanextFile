import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import { getArchivos, descargarArchivo, subirArchivo } from '../controllers/archivo.controller';

const router = Router();

// --- CONFIGURACIÓN DE MULTER ---
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        // Leemos la variable de entorno DENTRO de la función para asegurar que ya cargó
        const RUTA_DIRECTORIO = process.env.RUTA_COMPARTIDA || "C:/";
        
        // El cliente nos dirá en qué subcarpeta quiere guardarlo usando ?path=/carpeta
        const rutaObjetivo = (req.query.path as string) || "/";
        const rutaAbsoluta = path.join(RUTA_DIRECTORIO, rutaObjetivo);

        // Seguridad: Evitar que suban archivos fuera de la carpeta compartida
        if (!rutaAbsoluta.startsWith(path.resolve(RUTA_DIRECTORIO))) {
            return cb(new Error("Acceso denegado. Ruta inválida."), "");
        }

        // cb (callback) le dice a Multer: "El error es null, guarda el archivo en rutaAbsoluta"
        cb(null, rutaAbsoluta);
    },
    filename: (req, file, cb) => {
        // Guardamos el archivo con su nombre original
        // (Podrías agregarle la fecha aquí si quieres evitar que se sobreescriban archivos con el mismo nombre)
        cb(null, file.originalname);
    }
});

// Creamos el middleware de subida
const upload = multer({ storage });

// --- RUTAS ---
router.get('/', getArchivos);
router.get('/descargar', descargarArchivo);

// Agregamos el middleware 'upload.single("archivo")'.
// "archivo" es el nombre del campo que deberá usar el Frontend al enviar el formulario.
router.post('/subir', upload.single('archivo'), subirArchivo);

export default router;