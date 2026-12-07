import React, { useState } from 'react';
import { Maximize2, X } from 'lucide-react';
import { StoryPhase, TabId } from '../types';

import microbeImg from '../assets/specimens/microbe.jpg?inline';
import ediacaranImg from '../assets/specimens/ediacaran.jpg?inline';
import trilobiteImg from '../assets/specimens/trilobite.jpg?inline';
import amphibianImg from '../assets/specimens/amphibian.jpg?inline';
import dinosaurImg from '../assets/specimens/dinosaur.jpg?inline';
import mammalImg from '../assets/specimens/mammal.jpg?inline';
import earlyHumanImg from '../assets/specimens/early-human.jpg?inline';
import farmerImg from '../assets/specimens/farmer.jpg?inline';
import modernHumanImg from '../assets/specimens/modern-human.jpg?inline';

interface SpecimenVisual {
  src: string;
  shortTitle: string;
  caption: string;
}

function getSpecimenForPhase(phase: StoryPhase): SpecimenVisual | null {
  switch (phase.id) {
    case 'life-archean':
      return {
        src: microbeImg,
        shortTitle: 'Single-Celled Microbes',
        caption: 'Microscopic bacteria & archaea — Earth’s first living organisms.',
      };
    case 'life-oxygen':
      return {
        src: microbeImg,
        shortTitle: 'Cyanobacteria',
        caption: 'Sunlight-powered microbes that filled the oceans and sky with oxygen.',
      };
    case 'life-eukaryotes':
      return {
        src: microbeImg,
        shortTitle: 'Complex Cells',
        caption: 'Eukaryotic cells with nuclei — ancestors of all plants and animals.',
      };
    case 'life-snowball':
      return {
        src: ediacaranImg,
        shortTitle: 'Ediacaran Sea Fronds',
        caption: 'Earth’s first soft-bodied multicellular animals blooming after the global freeze.',
      };
    case 'life-cambrian':
      return {
        src: trilobiteImg,
        shortTitle: 'Trilobites',
        caption: 'Armored marine explorers with some of the earliest eyes on Earth.',
      };
    case 'life-forests':
      return {
        src: amphibianImg,
        shortTitle: 'Early Land Tetrapods',
        caption: 'Four-limbed pioneers crawling out of swamp forests onto dry land.',
      };
    case 'life-dinosaurs':
      return {
        src: dinosaurImg,
        shortTitle: 'Dinosaurs',
        caption: 'Feathered and giant reptiles that ruled land, sea, and sky for 180 million years.',
      };
    case 'life-asteroid':
      return {
        src: dinosaurImg,
        shortTitle: 'End of Dinosaurs',
        caption: 'Only feathered bird-lineage dinosaurs and small burrowing mammals survive.',
      };
    case 'life-mammals':
      return {
        src: mammalImg,
        shortTitle: 'Mammals',
        caption: 'Warm-blooded mammals expand into whales, elephants, mammoths, and primates.',
      };
    case 'hum-origins':
    case 'hum-migration':
    case 'hum-ice-age-art':
      return {
        src: earlyHumanImg,
        shortTitle: 'Early Homo sapiens',
        caption: 'Our earliest ancestors — toolmakers, storytellers, and global explorers.',
      };
    case 'hum-farming':
    case 'hum-civilizations':
      return {
        src: farmerImg,
        shortTitle: 'Farmers & Builders',
        caption: 'Settled human communities growing grain, building cities, and inventing writing.',
      };
    case 'hum-global':
    case 'hum-connected':
      return {
        src: modernHumanImg,
        shortTitle: 'Modern Humanity',
        caption: 'Eight billion people connected across one living planet under the stars.',
      };
    default:
      return null;
  }
}

interface DominantLifeInsetProps {
  tab: TabId;
  yearsAgo: number;
  phase: StoryPhase;
}

export const DominantLifeInset: React.FC<DominantLifeInsetProps> = ({ tab, yearsAgo, phase }) => {
  const [expanded, setExpanded] = useState(false);

  // Show only once life has begun on Earth (Life on Earth & Humanity tabs)
  if (tab === 'universe' || yearsAgo > 3_950_000_000) return null;

  const specimen = getSpecimenForPhase(phase);
  if (!specimen) return null;

  return (
    <>
      <button
        type="button"
        className="life-inset"
        onClick={() => setExpanded(true)}
        aria-label={`Inspect dominant life form: ${specimen.shortTitle}`}
        title="Click to enlarge"
      >
        <div className="life-inset-img-wrap">
          <img src={specimen.src} alt={specimen.shortTitle} className="life-inset-img" />
          <span className="life-inset-expand" aria-hidden="true">
            <Maximize2 size={11} />
          </span>
        </div>
        <div className="life-inset-meta">
          <span className="life-inset-eyebrow">Dominant Life</span>
          <span className="life-inset-title">{specimen.shortTitle}</span>
        </div>
      </button>

      {expanded && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={specimen.shortTitle}
          onClick={() => setExpanded(false)}
        >
          <div className="specimen-lightbox" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="icon-btn specimen-close"
              onClick={() => setExpanded(false)}
              aria-label="Close specimen view"
            >
              <X size={18} />
            </button>
            <img src={specimen.src} alt={specimen.shortTitle} className="specimen-lightbox-img" />
            <div className="specimen-lightbox-copy">
              <span className="eyebrow">Dominant Life Form · {phase.eraName}</span>
              <h3 className="specimen-lightbox-title">{specimen.shortTitle}</h3>
              <p className="specimen-lightbox-caption">{specimen.caption}</p>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
