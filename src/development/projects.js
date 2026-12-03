import dronza from '../../assets/img/development/dronza.webp'
import zeroHunger from '../../assets/img/development/zero-hunger.webp'
import chromeHome from '../../assets/img/development/chrome-home.webp'
import coldStorage from '../../assets/img/development/cold-storage.webp'
import diseasePredictor from '../../assets/img/development/disease-predictor.webp'

export const projects = [
  {
    id: 'dronza', title: 'Dronza', category: 'Drone services website',
    description: 'I paired a drone services guide with a landscape gallery so visitors can see the kind of imagery each service offers.',
    tags: ['HTML', 'CSS', 'Font Awesome'],
    source: 'https://github.com/divy-yadav/Dronza-Drone-Website',
    thumbnail: dronza, alt: 'The Dronza homepage, with a camera drone against a red mountain landscape.',
  },
  {
    id: 'zero-hunger', title: 'SDG 2: Zero Hunger', category: 'Educational website',
    description: 'A Tech Fest project exploring the UN’s Zero Hunger goal, its targets, and the challenges of making nutritious food accessible.',
    tags: ['HTML', 'CSS'],
    source: 'https://github.com/divy-yadav/SDG-Website',
    thumbnail: zeroHunger, alt: 'The Zero Hunger homepage, with its farmland banner, goal emblem, and topic navigation.',
  },
  {
    id: 'chrome-home', title: 'Chrome Home Page', category: 'Browser start page',
    description: 'I put search and my most-used shortcuts on one start page, then built an animated atom as its focal point.',
    tags: ['HTML', 'CSS', 'JavaScript'],
    source: 'https://github.com/divy-yadav/Chrome-Home-Page',
    thumbnail: chromeHome, alt: 'The start page showing its atom animation, search field, and website shortcuts.',
  },
  {
    id: 'cold-storage', title: 'Cold Storage App', category: 'Mobile app prototype',
    description: 'A Figma prototype for browsing cold storage facilities, checking stored items, and receiving storage notifications.',
    tags: ['Figma', 'Prototyping'],
    source: 'https://github.com/divy-yadav/Cold-Storage-App',
    thumbnail: coldStorage, alt: 'The Cold Storage prototype’s welcome screen with produce categories and a search field.',
  },
  {
    id: 'disease-predictor', title: 'Disease Prediction System', category: 'Desktop application',
    description: 'A machine learning project that takes up to five symptoms and displays predictions from four classifiers in one desktop interface.',
    tags: ['Python', 'Tkinter', 'scikit-learn'],
    source: 'https://github.com/divy-yadav/Disease-Prediction-System',
    thumbnail: diseasePredictor, alt: 'The Tkinter startup screen with symptom selectors and four model prediction controls.',
  },
]
