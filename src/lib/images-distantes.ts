/** Adresse autorisée pour les images redimensionnées par le site, déduite de celle des médias (racine d'un domaine ou sous-dossier). */
export function motifImages(media: URL) {
  return {
    protocol: media.protocol.replace(':', '') as 'http' | 'https',
    hostname: media.hostname,
    port: media.port,
    // Racine (https://media.wisal.ma) : `pathname` vaut « / » ; « //** » ne correspond à aucune image et Next.js les refuse toutes
    pathname: `${media.pathname.replace(/\/+$/, '')}/**`,
  };
}
