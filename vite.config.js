export default {
  optimizeDeps: { include: ['fflate', 'pdf-lib'] },
  server: { watch: { ignored: ['**/tmp/**', '**/DayMark.html'] } },
}
