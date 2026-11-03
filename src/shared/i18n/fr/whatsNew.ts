// Écran « Quoi de neuf » (une fois par version) : ton chaleureux, tutoiement.
export const whatsNew = {
  title: 'Quoi de neuf dans AV·WAN 1.6 ✨',
  intro: 'Une mise à jour pour celles et ceux qui pensent en signal flow : des entrées, des sorties, et tout l’audio analogique. Bonne découverte !',
  items: [
    { title: 'Entrées et sorties', text: 'Un port peut être une entrée ou une sortie : il devient un petit triangle qui pointe dans le sens du signal.' },
    { title: 'Ranger par sens', text: 'Entrées à gauche, sorties à droite, ou en haut et en bas : choisis l’orientation, la tuile se range toute seule.' },
    { title: 'Audio analogique', text: 'XLR, jack, RCA, speakON et bornier HP font leur entrée, avec les câbles micro / ligne et HP.' },
    { title: 'Console, ampli, HP, sub, DI', text: 'De nouveaux gabarits déjà orientés, du micro jusqu’au sub, prêts à glisser sur le canvas.' },
    { title: 'Des modèles connus', text: 'Crown XLS 1502, QSC K12.2 et KS118, Yamaha MG10XU, Radial ProDI, avec leurs vraies prises.' },
    { title: 'Noms des ports', text: 'Fini le survol : « Noms des ports » dans la légende, ou une case par appareil, affiche « MIC1 · XLR » à côté de chaque prise.' },
    { title: 'Le sens dans les fiches', text: 'Chaque branchement des fiches appareil dit si le port est une entrée ou une sortie.' }
  ],
  noteTitle: 'Bon à savoir',
  note: 'Les fichiers enregistrés en 1.6 ne s’ouvrent plus correctement dans la 1.5 ; une copie .bak de ton fichier d’origine est créée à côté de lui à la première ouverture.',
  close: 'C’est parti !'
} as const
