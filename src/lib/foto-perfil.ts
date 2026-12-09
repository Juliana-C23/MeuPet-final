/** Reduz fotos a um tamanho seguro para transmissão e armazenamento em MySQL. */
export async function compactarFotoPerfil(file: File): Promise<string> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 2 * 1024 * 1024)
    throw new Error("Escolha JPG, PNG ou WebP de até 2 MB.");
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("Não foi possível abrir a foto."));
      img.src = url;
    });
    if (!img.naturalWidth || !img.naturalHeight) throw new Error("Foto inválida.");
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Não foi possível processar a foto.");
    for (const limite of [800, 600, 400, 256]) {
      const escala = Math.min(1, limite / Math.max(img.naturalWidth, img.naturalHeight));
      canvas.width = Math.max(1, Math.round(img.naturalWidth * escala));
      canvas.height = Math.max(1, Math.round(img.naturalHeight * escala));
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      for (const qualidade of [0.85, 0.7, 0.5]) {
        const foto = canvas.toDataURL("image/jpeg", qualidade);
        if (foto.startsWith("data:image/jpeg;base64,") && foto.length <= 256 * 1024) return foto;
      }
    }
    throw new Error("Não foi possível reduzir a foto. Escolha outra imagem.");
  } finally {
    URL.revokeObjectURL(url);
  }
}
