// Comprehensive educational definitions for all built-in words.
// Perfect for offline/reliable classroom play and immediate load times.

export const LOCAL_DICTIONARY: Record<string, string> = {
  // Solutions & Solubility
  'SOLUTE': 'The substance that is dissolved in a solution (like sugar in sweet water).',
  'SOLVENT': 'The substance that dissolves another substance to form a solution (like water for sugar).',
  'SOLUBILITY': 'The measure of how much solute can dissolve in a given amount of solvent at a specific temperature.',
  'SOLUBLE': 'Capable of being dissolved, especially in a liquid like water.',
  'INSOLUBLE': 'Incapable of being dissolved in a liquid or solvent.',
  'MIXTURE': 'A material made up of two or more different chemical substances which are not chemically bonded.',
  'DISSOLVE': 'To mix completely with a liquid, forming a clear solution where the particles are no longer visible.',
  'SATURATED': 'A solution that has dissolved as much solute as it can possibly hold under normal conditions.',
  'UNSATURATED': 'A solution that contains less dissolved solute than it is capable of holding, meaning more solute can still dissolve.',
  'UN SATURATED': 'A solution that contains less dissolved solute than it is capable of holding, meaning more solute can still dissolve.',
  'SUPERSATURATED': 'A solution that contains more dissolved solute than is normally possible at a given temperature, making it highly unstable.',
  'SUPER SATURATED': 'A solution that contains more dissolved solute than is normally possible at a given temperature, making it highly unstable.',
  'SUSPENSION': 'A mixture in which particles can be seen and easily separated by settling or filtration.',
  'CONCENTRATION': 'The measure of how much solute is dissolved in a specific volume of solution.',

  // The Solar System
  'MERCURY': 'The smallest planet in our solar system and the closest one to the Sun.',
  'VENUS': 'The hottest planet in the solar system, covered in thick, heat-trapping clouds.',
  'EARTH': 'Our home planet, the third planet from the Sun, and the only place known to harbor life.',
  'MARS': 'The cold, dusty Red Planet with a thin atmosphere and polar ice caps.',
  'JUPITER': 'The largest planet in our solar system, famous for its Great Red Spot storm.',
  'SATURN': 'The beautiful gas giant famous for its massive and spectacular ring system.',
  'URANUS': 'An ice giant planet that uniquely rotates completely on its side.',
  'NEPTUNE': 'The eighth and most distant major planet orbiting our Sun, known for its deep blue color.',
  'ASTEROID': 'A small, rocky object that orbits the Sun, mostly found between Mars and Jupiter.',
  'COMET': 'An icy celestial object that releases gas and dust, forming a beautiful tail when near the Sun.',

  // Human Body Systems
  'SKELETON': 'The internal framework of bones that supports and protects the human body.',
  'HEART': 'The strong muscular organ that pumps blood throughout the entire body.',
  'LUNGS': 'The pair of breathing organs responsible for exchanging oxygen and carbon dioxide.',
  'BRAIN': 'The primary control center of the nervous system, responsible for thoughts, memory, and actions.',
  'STOMACH': 'The organ where food is mixed with juices and broken down during early digestion.',
  'MUSCLE': 'A band of fibrous tissue that contracts and relaxes to produce body movement.',
  'KIDNEY': 'An organ that filters waste from the blood and helps maintain fluid balance.',
  'VESSEL': 'A tube (like an artery or vein) that carries blood through tissues and organs.',
  'DIGESTION': 'The biological process of breaking down food into nutrients that the body can use.',
  'OXYGEN': 'The critical gas we breathe in to help our cells generate life energy.',

  // Ecosystem Adventure
  'PRODUCER': 'An organism, like a green plant, that makes its own food using sunlight.',
  'CONSUMER': 'An organism that obtains its energy by eating other plants or animals.',
  'PREDATOR': 'An animal that naturally hunts, captures, and feeds on other animals.',
  'PREY': 'An animal that is hunted and eaten by a predator.',
  'HABITAT': 'The specific natural home or environment where an organism lives and grows.',
  'FOREST': 'A large area covered chiefly with trees, plants, and wild undergrowth.',
  'WETLAND': 'A distinct ecosystem where land is covered or saturated by water, like a swamp or marsh.',
  'DESERT': 'A dry, barren region with extremely low rainfall, hot days, and sparse vegetation.',
  'BIOME': 'A large geographical community of plants and animals adapted to its specific climate.',
  'ECOLOGY': 'The branch of science dealing with how organisms interact with one another and their environment.',

  // States of Matter
  'SOLID': 'A state of matter that maintains a definite shape and a definite volume.',
  'LIQUID': 'A state of matter that has a definite volume but takes the shape of its container.',
  'GAS': 'A state of matter with no definite shape or volume, expanding to fill any container.',
  'PLASMA': 'A super-hot, high-energy state of matter consisting of electrically charged particles.',
  'ATOM': 'The basic building block of all matter, composed of protons, neutrons, and electrons.',
  'MOLECULE': 'A group of two or more atoms chemically bonded together.',
  'MELTING': 'The process of changing state from a solid to a liquid using heat.',
  'BOILING': 'The rapid phase transition of a liquid into a gas when heated to its boiling point.',
  'DENSITY': 'The measure of how much mass is packed into a given volume of a substance.',
  'VOLUME': 'The amount of three-dimensional space that a substance or object occupies.',

  // Force and Motion
  'GRAVITY': 'The invisible force that pulls objects toward one another, keeping us on the ground.',
  'FRICTION': 'The force that resists the relative motion of two surfaces sliding against each other.',
  'INERTIA': 'The tendency of an object to resist any change in its state of motion or rest.',
  'VELOCITY': 'The measurement of the speed of an object in a specific, given direction.',
  'ACCELERATION': 'The rate at which an object changes its speed or direction over time.',
  'MOMENTUM': 'The quantity of motion that a moving body possesses, depending on mass and velocity.',
  'MASS': 'The measurement of how much matter is contained within an object.',
  'BALANCED': 'Forces that are equal in magnitude and opposite in direction, causing no change in motion.',
  'NEWTON': 'The metric unit of force, named after the famous scientist who discovered gravity.'
};

/**
 * Gets a definition for a word. First checks the local offline dictionary.
 * If not found, attempts to fetch from the server API, with a fallback.
 */
export async function getWordDescription(word: string, topic: string): Promise<string> {
  const cleanWord = word.trim().toUpperCase();
  if (LOCAL_DICTIONARY[cleanWord]) {
    return LOCAL_DICTIONARY[cleanWord];
  }

  try {
    const response = await fetch('/api/get-clue', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ word, topic }),
    });
    if (response.ok) {
      const data = await response.json();
      if (data && data.clue) {
        return data.clue;
      }
    }
  } catch (err) {
    console.warn('API fetch for clue failed, using fallback', err);
  }

  // Final fallback
  return `An important lesson term and concept related to the topic of "${topic}".`;
}
