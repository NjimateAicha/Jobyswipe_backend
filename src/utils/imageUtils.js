const fs = require('fs');
const path = require('path');

/**
 * Sauvegarder une image base64 sur le disque
 * @param {string} base64String - Chaîne base64 avec ou sans préfixe data:image/...
 * @param {string} folder - Dossier de destination (ex: 'profile_pics')
 * @returns {Promise<string>} - Chemin relatif du fichier sauvegardé (ex: '/uploads/profile_pics/filename.jpg')
 */
async function saveBase64Image(base64String, folder = 'profile_pics') {
  try {
    // Enlever le préfixe data URI si présent
    let base64Data = base64String.replace(/^data:image\/\w+;base64,/, '');
    
    // Déterminer l'extension à partir du préfixe ou utiliser .jpg par défaut
    let extension = '.jpg';
    if (base64String.startsWith('data:image/png')) {
      extension = '.png';
    } else if (base64String.startsWith('data:image/jpeg') || base64String.startsWith('data:image/jpg')) {
      extension = '.jpg';
    } else if (base64String.startsWith('data:image/gif')) {
      extension = '.gif';
    } else if (base64String.startsWith('data:image/webp')) {
      extension = '.webp';
    }
    
    // Créer le dossier s'il n'existe pas
    const uploadDir = path.join(__dirname, '..', 'uploads', folder);
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    
    // Générer un nom de fichier unique
    const uniqueName = Date.now() + '-' + Math.round(Math.random() * 1E9) + extension;
    const filePath = path.join(uploadDir, uniqueName);
    
    // Convertir base64 en buffer et sauvegarder
    const buffer = Buffer.from(base64Data, 'base64');
    fs.writeFileSync(filePath, buffer);
    
    // Retourner le chemin relatif pour l'URL
    return `/uploads/${folder}/${uniqueName}`;
  } catch (error) {
    console.error('Error saving base64 image:', error);
    throw error;
  }
}

/**
 * Supprimer un fichier image
 * @param {string} filePath - Chemin relatif du fichier (ex: '/uploads/profile_pics/filename.jpg')
 */
function deleteImageFile(filePath) {
  try {
    if (!filePath) return;
    
    // Convertir le chemin relatif en chemin absolu
    const absolutePath = path.join(__dirname, '..', filePath);
    
    // Supprimer le fichier s'il existe
    if (fs.existsSync(absolutePath)) {
      fs.unlinkSync(absolutePath);
      console.log(`✅ Deleted image file: ${filePath}`);
    }
  } catch (error) {
    console.error('Error deleting image file:', error);
    // Ne pas throw pour éviter de bloquer les autres opérations
  }
}

module.exports = {
  saveBase64Image,
  deleteImageFile
};

