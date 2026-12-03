export const channels = [
  { id: '1lmyuhVzoTodJR1VMdHRg7f9JUl5jL_v-', name: "India and It's Eras", size: '1.53 GB' },
  { id: '1OlIrVwxoSaJlA6lOjFpe4rEURpGZu2Q6', name: 'Opening EHMUN', size: '200.8 MB' },
  { id: '1ztLl1E-kPSho4BzJXrs3wgITEYeBgNPb', name: 'Theme EHMUN', size: '152.4 MB' },
  { id: '1xzYqQABOCHCxqEnERFU0W7w99gFij1-i', name: 'Closing EHMUN', size: '341.4 MB' },
  { id: '1XWrBkh-XpLk2oD_MMiFKoZLAeozMxu4z', name: 'Creasume Intro Reel', size: '360.5 MB' },
  { id: '1mO64XxZY5T57xZDztKDJFVi55u5ht2N5', name: 'EHKCA Theme', size: '17.9 MB' },
  { id: '10bySV91t4PhZv722V-1dq1QaQV4XEcLu', name: 'The Women of India', size: '109.2 MB' },
  { id: '1yP3pQodOv4i41bDBHIG94buKfiLtU103', name: 'Becoming Divy Intro', size: '237.6 MB' },
  { id: '1MvejN_0oxegNcuLS8jDIlCouzHu3K6UV', name: 'Spiderman Edit', size: '162.3 MB' },
  { id: '1bZO0jFnw-uuTpE7ruydmgc1WYIeLYKMW', name: 'Fiverr Zapher', size: '1.15 GB' },
  { id: '10KlE-UMJqeaDPisT7H1ELlJrSWbKR4vq', name: 'Fiverr Primemasterplay', size: '389 MB' },
].map(channel => ({
  ...channel,
  stream: `./media/edits/${channel.id}.mp4`,
  preview: `https://drive.google.com/file/d/${channel.id}/preview`,
  fullEdit: `https://drive.google.com/file/d/${channel.id}/view`,
}))
