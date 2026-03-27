import { Request, Response } from "express";
import fs from "fs/promises";
import path from "path";


// Con este controlador se obtienen los archivos de las diferentes carpetas que se neveguen.
export const getArchivos = async (req: Request, res: Response): Promise<void> => {
    try {
        const RUTA_DIRECTORIO: string = process.env.RUTA_COMPARTIDA || "C:/";
        const rutaObjetivo = (req.query.path as string) || "/";
        const rutaAbsoluta = path.join(RUTA_DIRECTORIO, rutaObjetivo);

        // MEDIDA DE SEGURIDAD CRUCIAL: Evitar que usen "../" para salir de la carpeta raíz
        if (!rutaAbsoluta.startsWith(path.resolve(RUTA_DIRECTORIO))) {
            res.status(403).json({ error: 'Acceso denegado. No puedes salir del directorio raíz.' });
            return;
        }

        // Leemos el contenido de la carpeta
        const items = await fs.readdir(rutaAbsoluta, { withFileTypes: true });

        // Formateamos la respuesta para que el Frontend la entienda fácilmente
        const archivosFormateados = await Promise.all(items.map(async item => {
            const rutaArchivo = path.join(rutaAbsoluta, item.name);
            const stats = await fs.stat(rutaArchivo);
            return {
                name: item.name,
                isDirectory: item.isDirectory(),
                size: stats.size,
                modifiedAt: stats.mtime,
                createdAt: stats.ctime,
                extension: path.extname(item.name)
            };
        }));

        // Ordenamos: primero las carpetas, luego los archivos
        archivosFormateados.sort((a, b) => {
            if (a.isDirectory && !b.isDirectory) return -1;
            if (!a.isDirectory && b.isDirectory) return 1;
            return a.name.localeCompare(b.name);
        });

        res.json({
            currentPath: rutaObjetivo,
            items: archivosFormateados
        });
        
    } catch (error:any) {
        console.error("Error al obtener archivos:", error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
}

// Con este controlador se descargan los archivos.
export const descargarArchivo = async (req: Request, res: Response): Promise<void> => {
    const RUTA_DIRECTORIO: string = process.env.RUTA_COMPARTIDA || "C:/"
    try {
        // Obtenemos la ruta del archivo
        const rutaRelativa = req.query.path as string;

        // Verificamos que se haya proporcionado una ruta
        if (!rutaRelativa) {
            res.status(400).json({ error: 'No se especificó la ruta del archivo' });
            return;
        }

        // Construimos la ruta absoluta
        const rutaAbsoluta = path.join(RUTA_DIRECTORIO, rutaRelativa);

        // Verificamos que la ruta absoluta no salga del directorio raíz
        if (!rutaAbsoluta.startsWith(path.resolve(RUTA_DIRECTORIO))) {
            res.status(403).json({ error: 'Acceso denegado. No puedes salir del directorio raíz.' });
            return;
        }

        // Obtenemos los stats del archivo
        const stats = await fs.stat(rutaAbsoluta);

        // Verificamos si no es una carpeta y si lo es no dejamos descargar.
        if (stats.isDirectory()) {
            res.status(400).json({ error: 'No se puede descargar una carpeta' });
            return;
        }

        res.download(rutaAbsoluta, (err)=>{
            if (err) {
                console.error("Ocurrio un error en la descarga!", err);
                res.status(500).json({ error: 'Error interno del servidor' });
            }
        })
        

    } catch (error) {
        console.error("Error al descargar:", error);
        res.status(404).json({ error: 'El archivo no existe o no se pudo acceder.' });
    }
}

// Con este controlador se suben los archivos.
export const subirArchivo = async (req: Request, res: Response): Promise<void> => {
    try {
        // Multer inyecta el objeto "file" en la request si todo sale bien
        if (!req.file) {
            res.status(400).json({ error: 'No se recibió ningún archivo.' });
            return;
        }

        res.json({ 
            message: 'Archivo subido exitosamente', 
            filename: req.file.originalname,
            path: req.query.path || "/"
        });
        
    } catch (error) {
        console.error("Error al procesar la subida:", error);
        res.status(500).json({ error: 'Error interno al subir el archivo.' });
    }
};