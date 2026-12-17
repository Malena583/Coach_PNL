import TechniqueLibraryItems from '../library/TechniqueLibraryItems.jsx';
import TechniqueGames from '../games/TechniqueGames.jsx';

function TechniqueRelatedContent({ item }) {
  return (
    <>
      <TechniqueLibraryItems item={item} />
      <TechniqueGames item={item} />
    </>
  );
}

export default TechniqueRelatedContent;
