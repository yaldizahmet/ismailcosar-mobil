// Expo modüllerinin hazır Android paketleri (expo.modules.*, host.exp.exponent:*) node_modules içindeki
// local-maven-repo klasörlerinde zaten var. Gradle yine de önce Maven Central'a soruyor; Central 429
// (Too Many Requests) dönünce derleme düşüyor. Bu eklenti o grupları Central'dan hariç tutar,
// böylece doğrudan yerel kopyalardan çözülürler.
const { withProjectBuildGradle } = require('expo/config-plugins');

const ISARET = '// maven-yerel: expo gruplari Central disinda';
const BLOK = `
${ISARET}
allprojects {
  repositories.configureEach { repo ->
    if (repo instanceof MavenArtifactRepository && repo.url.toString().contains('repo.maven.apache.org')) {
      repo.content {
        excludeGroup 'host.exp.exponent'
        excludeGroupByRegex 'expo\\\\.modules(\\\\..*)?'
      }
    }
  }
}
`;

module.exports = function mavenYerel(config) {
  return withProjectBuildGradle(config, (c) => {
    if (c.modResults.language === 'groovy' && !c.modResults.contents.includes(ISARET)) {
      c.modResults.contents += BLOK;
    }
    return c;
  });
};
