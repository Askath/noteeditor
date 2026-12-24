function releaseVersion(tag) {
  if (/^v\d{2}\.\d{2}\.\d{2}$/.test(tag)) {
    const date = '20' + tag.slice(1).replaceAll('.', '-');
    const parsed = new Date(date);
    if (Number.isFinite(parsed.getTime()) && parsed.toISOString().startsWith(date)) {
      return tag.slice(1).split('.').map(Number).join('.');
    }
  }
  throw new Error('Invalid release tag. Expected a calendar date in vYY.MM.DD format.');
}

module.exports = releaseVersion;

if (require.main === module) console.log(releaseVersion(process.argv[2]));
