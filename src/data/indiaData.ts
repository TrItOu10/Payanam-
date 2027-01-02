import { City, RegionName, TransportMode } from '../types/game';

export const CITIES: Omit<City, 'country' | 'stateOrRegion'>[] = [
  // ===================== TAMIL NADU & PUDUCHERRY (South) =====================
  { id: 'chennai', name: 'Chennai', state: 'Tamil Nadu', region: 'South', tier: 1, lat: 13.0827, lon: 80.2707, industries: ['Auto Parts', 'Electronics', 'Port Containers'], demandScore: 96, hubCostInr: 1200000, coastal: true, hasRailHub: true, isPort: true, hasAirport: true },
  { id: 'ennore', name: 'Ennore', state: 'Tamil Nadu', region: 'South', tier: 3, lat: 13.2133, lon: 80.3219, industries: ['Thermal Coal', 'Auto Export Port', 'Petrochem'], demandScore: 68, hubCostInr: 560000, coastal: true, isPort: true },
  { id: 'avadi', name: 'Avadi', state: 'Tamil Nadu', region: 'South', tier: 3, lat: 13.1067, lon: 80.0970, industries: ['Engineering Goods', 'FMCG', 'Hardware'], demandScore: 56, hubCostInr: 450000 },
  { id: 'sriperumbudur', name: 'Sriperumbudur', state: 'Tamil Nadu', region: 'South', tier: 2, lat: 12.9675, lon: 79.9419, industries: ['EV & Auto OEM', 'Electronics', 'Industrial Cargo'], demandScore: 84, hubCostInr: 720000 },
  { id: 'kanchipuram', name: 'Kancheepuram', state: 'Tamil Nadu', region: 'South', tier: 3, lat: 12.8342, lon: 79.7036, industries: ['Silk Textiles', 'Pilgrim Travel', 'Agro Goods'], demandScore: 58, hubCostInr: 460000 },
  { id: 'vellore', name: 'Vellore', state: 'Tamil Nadu', region: 'South', tier: 3, lat: 12.9165, lon: 79.1325, industries: ['Leather Goods', 'Healthcare', 'Auto Parts'], demandScore: 62, hubCostInr: 500000, hasRailHub: true },
  { id: 'krishnagiri', name: 'Krishnagiri', state: 'Tamil Nadu', region: 'South', tier: 3, lat: 12.5186, lon: 78.2137, industries: ['Mangoes & Agro', 'Granite', 'Highway Hub'], demandScore: 59, hubCostInr: 460000 },
  { id: 'dharmapuri', name: 'Dharmapuri', state: 'Tamil Nadu', region: 'South', tier: 3, lat: 12.1211, lon: 78.1582, industries: ['Mangoes', 'Granite', 'Spinning Mills'], demandScore: 53, hubCostInr: 430000 },
  { id: 'hosur', name: 'Hosur', state: 'Tamil Nadu', region: 'South', tier: 2, lat: 12.7409, lon: 77.8253, industries: ['EV Scooters', 'Auto Parts', 'Precision Tools'], demandScore: 82, hubCostInr: 680000 },
  { id: 'villupuram', name: 'Villupuram', state: 'Tamil Nadu', region: 'South', tier: 3, lat: 11.9401, lon: 79.4861, industries: ['Rice', 'Sugar', 'Rail Junction'], demandScore: 55, hubCostInr: 440000, hasRailHub: true },
  { id: 'puducherry', name: 'Puducherry', state: 'Puducherry', region: 'South', tier: 2, lat: 11.9416, lon: 79.8083, industries: ['Pharma', 'Tourism', 'Textiles'], demandScore: 67, hubCostInr: 560000, coastal: true },
  { id: 'cuddalore', name: 'Cuddalore', state: 'Tamil Nadu', region: 'South', tier: 3, lat: 11.7480, lon: 79.7714, industries: ['Chemicals', 'Cashews', 'Port Trade'], demandScore: 54, hubCostInr: 440000, coastal: true },
  { id: 'salem', name: 'Salem', state: 'Tamil Nadu', region: 'South', tier: 2, lat: 11.6643, lon: 78.1460, industries: ['Steel', 'Sago', 'Textiles'], demandScore: 68, hubCostInr: 560000, ghat: true, hasRailHub: true },
  { id: 'namakkal', name: 'Namakkal', state: 'Tamil Nadu', region: 'South', tier: 3, lat: 11.2189, lon: 78.1674, industries: ['Poultry & Eggs', 'Truck Bodywork', 'Logistics Hub'], demandScore: 76, hubCostInr: 520000 },
  { id: 'erode', name: 'Erode', state: 'Tamil Nadu', region: 'South', tier: 3, lat: 11.3410, lon: 77.7172, industries: ['Turmeric', 'Handloom', 'Poultry'], demandScore: 61, hubCostInr: 480000, hasRailHub: true },
  { id: 'tiruppur', name: 'Tiruppur', state: 'Tamil Nadu', region: 'South', tier: 2, lat: 11.1085, lon: 77.3411, industries: ['Knitwear', 'Textiles', 'Export Garments'], demandScore: 79, hubCostInr: 620000 },
  { id: 'coimbatore', name: 'Coimbatore', state: 'Tamil Nadu', region: 'South', tier: 2, lat: 11.0168, lon: 76.9558, industries: ['Textiles', 'Machinery', 'Auto Pumps'], demandScore: 83, hubCostInr: 720000, ghat: true, hasRailHub: true, hasAirport: true },
  { id: 'ooty', name: 'Ooty', state: 'Tamil Nadu', region: 'South', tier: 3, lat: 11.4102, lon: 76.6950, industries: ['Nilgiri Tea', 'Vegetables', 'Hill Tourism'], demandScore: 52, hubCostInr: 460000, ghat: true },
  { id: 'karur', name: 'Karur', state: 'Tamil Nadu', region: 'South', tier: 3, lat: 10.9601, lon: 78.0766, industries: ['Home Textiles', 'Bus Bodywork', 'Paper'], demandScore: 64, hubCostInr: 490000 },
  { id: 'trichy', name: 'Tiruchirappalli', state: 'Tamil Nadu', region: 'South', tier: 2, lat: 10.7905, lon: 78.7047, industries: ['Steel Fabrications', 'Agro Produce', 'Passenger Hub'], demandScore: 69, hubCostInr: 580000, hasRailHub: true, hasAirport: true },
  { id: 'thanjavur', name: 'Thanjavur', state: 'Tamil Nadu', region: 'South', tier: 3, lat: 10.7870, lon: 79.1378, industries: ['Delta Rice', 'Agro Goods', 'Handicrafts'], demandScore: 57, hubCostInr: 450000 },
  { id: 'nagapattinam', name: 'Nagapattinam', state: 'Tamil Nadu', region: 'South', tier: 3, lat: 10.7672, lon: 79.8449, industries: ['Seafood', 'Minor Port', 'Coastal Trade'], demandScore: 54, hubCostInr: 440000, coastal: true },
  { id: 'pudukkottai', name: 'Pudukkottai', state: 'Tamil Nadu', region: 'South', tier: 3, lat: 10.3797, lon: 78.8208, industries: ['Granite', 'Rice', 'Cotton'], demandScore: 50, hubCostInr: 420000 },
  { id: 'dindigul', name: 'Dindigul', state: 'Tamil Nadu', region: 'South', tier: 3, lat: 10.3673, lon: 77.9803, industries: ['Locks & Hardware', 'Leather', 'Spinning Mills'], demandScore: 57, hubCostInr: 450000 },
  { id: 'theni', name: 'Theni', state: 'Tamil Nadu', region: 'South', tier: 3, lat: 10.0104, lon: 77.4768, industries: ['Grapes & Cardamom', 'Cotton', 'Ghat Trade'], demandScore: 52, hubCostInr: 430000, ghat: true },
  { id: 'madurai', name: 'Madurai', state: 'Tamil Nadu', region: 'South', tier: 2, lat: 9.9252, lon: 78.1198, industries: ['Spices', 'Textiles', 'Pilgrim Travel'], demandScore: 74, hubCostInr: 650000, hasRailHub: true, hasAirport: true },
  { id: 'sivakasi', name: 'Sivakasi', state: 'Tamil Nadu', region: 'South', tier: 3, lat: 9.4533, lon: 77.8024, industries: ['Printing & Packaging', 'Matches', 'Fireworks'], demandScore: 66, hubCostInr: 490000 },
  { id: 'virudhunagar', name: 'Virudhunagar', state: 'Tamil Nadu', region: 'South', tier: 3, lat: 9.5680, lon: 77.9624, industries: ['Edible Oil', 'Spices', 'Textiles'], demandScore: 54, hubCostInr: 440000 },
  { id: 'ramanathapuram', name: 'Ramanathapuram', state: 'Tamil Nadu', region: 'South', tier: 3, lat: 9.3639, lon: 78.8395, industries: ['Dry Chillies', 'Marine Cargo', 'Coastal Salt'], demandScore: 51, hubCostInr: 430000, coastal: true },
  { id: 'tirunelveli', name: 'Tirunelveli', state: 'Tamil Nadu', region: 'South', tier: 3, lat: 8.7139, lon: 77.7567, industries: ['Cement', 'Wind Parts', 'Agro Goods'], demandScore: 59, hubCostInr: 470000, hasRailHub: true },
  { id: 'tuticorin', name: 'Thoothukudi', state: 'Tamil Nadu', region: 'South', tier: 2, lat: 8.7642, lon: 78.1348, industries: ['Port Cargo', 'Salt', 'Chemicals'], demandScore: 74, hubCostInr: 580000, coastal: true, hasRailHub: true, isPort: true },
  { id: 'kanyakumari', name: 'Kanyakumari', state: 'Tamil Nadu', region: 'South', tier: 3, lat: 8.0883, lon: 77.5385, industries: ['Tourism', 'Wind Power', 'Seafood'], demandScore: 54, hubCostInr: 440000, coastal: true },

  // ===================== KERALA (South) =====================
  { id: 'thiruvananthapuram', name: 'Thiruvananthapuram', state: 'Kerala', region: 'South', tier: 2, lat: 8.5241, lon: 76.9366, industries: ['Electronics', 'Tourism', 'Coir'], demandScore: 70, hubCostInr: 620000, coastal: true, hasRailHub: true, hasAirport: true },
  { id: 'kollam', name: 'Kollam', state: 'Kerala', region: 'South', tier: 3, lat: 8.8932, lon: 76.6141, industries: ['Cashews', 'Marine Cargo', 'Coir'], demandScore: 58, hubCostInr: 470000, coastal: true },
  { id: 'alappuzha', name: 'Alappuzha', state: 'Kerala', region: 'South', tier: 3, lat: 9.4981, lon: 76.3388, industries: ['Coir', 'Seafood', 'Tourism'], demandScore: 55, hubCostInr: 460000, coastal: true },
  { id: 'kottayam', name: 'Kottayam', state: 'Kerala', region: 'South', tier: 3, lat: 9.5916, lon: 76.5222, industries: ['Natural Rubber', 'Spices', 'Publishing'], demandScore: 59, hubCostInr: 480000 },
  { id: 'kochi', name: 'Kochi', state: 'Kerala', region: 'South', tier: 2, lat: 9.9312, lon: 76.2673, industries: ['Spices', 'Port Containers', 'Rubber'], demandScore: 84, hubCostInr: 760000, coastal: true, hasRailHub: true, isPort: true, hasAirport: true },
  { id: 'thrissur', name: 'Thrissur', state: 'Kerala', region: 'South', tier: 3, lat: 10.5276, lon: 76.2144, industries: ['Gold & Retail', 'Tiles', 'FMCG'], demandScore: 62, hubCostInr: 510000, hasRailHub: true },
  { id: 'palakkad', name: 'Palakkad', state: 'Kerala', region: 'South', tier: 3, lat: 10.7867, lon: 76.6548, industries: ['Rice', 'Rail Equip', 'Border Logistics'], demandScore: 62, hubCostInr: 490000, ghat: true, hasRailHub: true },
  { id: 'malappuram', name: 'Malappuram', state: 'Kerala', region: 'South', tier: 3, lat: 11.0510, lon: 76.0711, industries: ['Timber', 'Spices', 'Retail'], demandScore: 54, hubCostInr: 450000 },
  { id: 'kozhikode', name: 'Kozhikode', state: 'Kerala', region: 'South', tier: 2, lat: 11.2588, lon: 75.7804, industries: ['Spices', 'Timber', 'Retail'], demandScore: 68, hubCostInr: 580000, coastal: true, hasRailHub: true, hasAirport: true },
  { id: 'kannur', name: 'Kannur', state: 'Kerala', region: 'South', tier: 3, lat: 11.8745, lon: 75.3704, industries: ['Handloom', 'Plywood', 'Spices'], demandScore: 57, hubCostInr: 470000, coastal: true },
  { id: 'kasaragod', name: 'Kasaragod', state: 'Kerala', region: 'South', tier: 3, lat: 12.4996, lon: 74.9869, industries: ['Arecanut', 'Cashews', 'Border Trade'], demandScore: 52, hubCostInr: 430000, coastal: true },

  // ===================== KARNATAKA (South) =====================
  { id: 'bengaluru', name: 'Bengaluru', state: 'Karnataka', region: 'South', tier: 1, lat: 12.9716, lon: 77.5946, industries: ['IT Hardware', 'E-Commerce', 'Aerospace Parts'], demandScore: 98, hubCostInr: 1350000, hasRailHub: true, hasAirport: true },
  { id: 'mysuru', name: 'Mysuru', state: 'Karnataka', region: 'South', tier: 2, lat: 12.2958, lon: 76.6394, industries: ['Silk', 'Tourism', 'Food Processing'], demandScore: 68, hubCostInr: 590000, hasRailHub: true },
  { id: 'mangaluru', name: 'Mangaluru', state: 'Karnataka', region: 'South', tier: 2, lat: 12.9141, lon: 74.8560, industries: ['Petrochemicals', 'Seafood', 'Coffee'], demandScore: 73, hubCostInr: 640000, coastal: true, ghat: true, hasRailHub: true, isPort: true, hasAirport: true },
  { id: 'udupi', name: 'Udupi', state: 'Karnataka', region: 'South', tier: 3, lat: 13.3409, lon: 74.7421, industries: ['Coastal Trade', 'Cashews', 'Tourism'], demandScore: 55, hubCostInr: 460000, coastal: true },
  { id: 'tumakuru', name: 'Tumakuru', state: 'Karnataka', region: 'South', tier: 3, lat: 13.3379, lon: 77.1173, industries: ['Food Parks', 'Industrial Machinery', 'Agro'], demandScore: 60, hubCostInr: 480000 },
  { id: 'shivamogga', name: 'Shivamogga', state: 'Karnataka', region: 'South', tier: 3, lat: 13.9299, lon: 75.5681, industries: ['Arecanut', 'Spices', 'Rice'], demandScore: 55, hubCostInr: 460000, ghat: true },
  { id: 'davangere', name: 'Davanagere', state: 'Karnataka', region: 'South', tier: 3, lat: 14.4644, lon: 75.9218, industries: ['Cotton', 'Maize', 'Textiles'], demandScore: 57, hubCostInr: 470000 },
  { id: 'ballari', name: 'Ballari', state: 'Karnataka', region: 'South', tier: 3, lat: 15.1394, lon: 76.9214, industries: ['Steel', 'Iron Ore', 'Jeans Apparel'], demandScore: 66, hubCostInr: 520000, hasRailHub: true },
  { id: 'hubballi', name: 'Hubballi-Dharwad', state: 'Karnataka', region: 'South', tier: 2, lat: 15.3647, lon: 75.1240, industries: ['Cotton', 'Logistics', 'Engineering'], demandScore: 67, hubCostInr: 560000, hasRailHub: true },
  { id: 'belagavi', name: 'Belagavi', state: 'Karnataka', region: 'South', tier: 2, lat: 15.8497, lon: 74.4977, industries: ['Foundry Parts', 'Sugar', 'Aerospace'], demandScore: 65, hubCostInr: 550000, ghat: true },
  { id: 'vijayapura', name: 'Vijayapura', state: 'Karnataka', region: 'South', tier: 3, lat: 16.8302, lon: 75.7100, industries: ['Grapes', 'Cement', 'Oilseeds'], demandScore: 54, hubCostInr: 450000 },
  { id: 'kalaburagi', name: 'Kalaburagi', state: 'Karnataka', region: 'South', tier: 3, lat: 17.3297, lon: 76.8343, industries: ['Pulses (Tur Dal)', 'Cement', 'Grain'], demandScore: 58, hubCostInr: 470000, hasRailHub: true },

  // ===================== ANDHRA PRADESH & TELANGANA (South) =====================
  { id: 'hyderabad', name: 'Hyderabad', state: 'Telangana', region: 'South', tier: 1, lat: 17.3850, lon: 78.4867, industries: ['Pharma', 'Electronics', 'E-Commerce'], demandScore: 94, hubCostInr: 1150000, hasRailHub: true, hasAirport: true },
  { id: 'warangal', name: 'Warangal', state: 'Telangana', region: 'South', tier: 3, lat: 17.9689, lon: 79.5941, industries: ['Cotton', 'Rice', 'Granite'], demandScore: 58, hubCostInr: 460000, hasRailHub: true },
  { id: 'karimnagar', name: 'Karimnagar', state: 'Telangana', region: 'South', tier: 3, lat: 18.4386, lon: 79.1288, industries: ['Granite', 'Rice', 'Cement'], demandScore: 55, hubCostInr: 450000 },
  { id: 'nizamabad', name: 'Nizamabad', state: 'Telangana', region: 'South', tier: 3, lat: 18.6725, lon: 78.0941, industries: ['Turmeric', 'Agro Goods', 'Maize'], demandScore: 54, hubCostInr: 440000 },
  { id: 'khammam', name: 'Khammam', state: 'Telangana', region: 'South', tier: 3, lat: 17.2473, lon: 80.1514, industries: ['Chillies', 'Minerals', 'Timber'], demandScore: 52, hubCostInr: 440000 },
  { id: 'tirupati', name: 'Tirupati', state: 'Andhra Pradesh', region: 'South', tier: 2, lat: 13.6288, lon: 79.4192, industries: ['Electronics', 'Pilgrim Travel', 'FMCG'], demandScore: 76, hubCostInr: 620000, hasRailHub: true, hasAirport: true },
  { id: 'nellore', name: 'Nellore', state: 'Andhra Pradesh', region: 'South', tier: 3, lat: 14.4426, lon: 79.9865, industries: ['Aquaculture', 'Rice', 'Port Cargo'], demandScore: 60, hubCostInr: 480000, coastal: true, hasRailHub: true },
  { id: 'kadapa', name: 'Kadapa', state: 'Andhra Pradesh', region: 'South', tier: 3, lat: 14.4673, lon: 78.8242, industries: ['Cement', 'Limestone', 'Citrus'], demandScore: 54, hubCostInr: 440000 },
  { id: 'anantapur', name: 'Anantapur', state: 'Andhra Pradesh', region: 'South', tier: 3, lat: 14.6819, lon: 77.6006, industries: ['Auto OEM', 'Groundnuts', 'Solar Parts'], demandScore: 61, hubCostInr: 490000 },
  { id: 'ongole', name: 'Ongole', state: 'Andhra Pradesh', region: 'South', tier: 3, lat: 15.5057, lon: 80.0499, industries: ['Granite', 'Tobacco', 'Dairy'], demandScore: 54, hubCostInr: 440000, coastal: true },
  { id: 'kurnool', name: 'Kurnool', state: 'Andhra Pradesh', region: 'South', tier: 3, lat: 15.8281, lon: 78.0373, industries: ['Cement', 'Cotton', 'Agro'], demandScore: 56, hubCostInr: 460000 },
  { id: 'guntur', name: 'Guntur', state: 'Andhra Pradesh', region: 'South', tier: 3, lat: 16.3067, lon: 80.4365, industries: ['Chillies', 'Tobacco', 'Cotton'], demandScore: 62, hubCostInr: 490000 },
  { id: 'vijayawada', name: 'Vijayawada', state: 'Andhra Pradesh', region: 'South', tier: 2, lat: 16.5062, lon: 80.6480, industries: ['Agro Produce', 'Auto Trade', 'Passenger Hub'], demandScore: 76, hubCostInr: 640000, hasRailHub: true, hasAirport: true },
  { id: 'rajahmundry', name: 'Rajahmundry', state: 'Andhra Pradesh', region: 'South', tier: 3, lat: 17.0005, lon: 81.8040, industries: ['Paper', 'Oil & Gas', 'Agro Goods'], demandScore: 59, hubCostInr: 480000 },
  { id: 'kakinada', name: 'Kakinada', state: 'Andhra Pradesh', region: 'South', tier: 3, lat: 16.9891, lon: 82.2475, industries: ['Fertilizers', 'Port Cargo', 'Seafood'], demandScore: 66, hubCostInr: 520000, coastal: true, isPort: true },
  { id: 'visakhapatnam', name: 'Visakhapatnam', state: 'Andhra Pradesh', region: 'South', tier: 2, lat: 17.6868, lon: 83.2185, industries: ['Steel', 'Port Cargo', 'Pharma'], demandScore: 81, hubCostInr: 720000, coastal: true, hasRailHub: true, isPort: true, hasAirport: true },

  // ===================== MAHARASHTRA & GOA (West) =====================
  { id: 'mumbai', name: 'Mumbai', state: 'Maharashtra', region: 'West', tier: 1, lat: 19.0760, lon: 72.8777, industries: ['JNPT Containers', 'FMCG', 'Apparel'], demandScore: 100, hubCostInr: 1500000, coastal: true, hasRailHub: true, isPort: true, hasAirport: true },
  { id: 'navi_mumbai', name: 'Navi Mumbai', state: 'Maharashtra', region: 'West', tier: 2, lat: 19.0330, lon: 73.0297, industries: ['Port Containers', 'Cold Chain', 'E-Commerce'], demandScore: 90, hubCostInr: 1020000, coastal: true, hasRailHub: true, isPort: true },
  { id: 'thane', name: 'Thane', state: 'Maharashtra', region: 'West', tier: 2, lat: 19.2183, lon: 72.9781, industries: ['Chemicals', 'FMCG', 'Express Parcels'], demandScore: 84, hubCostInr: 860000 },
  { id: 'bhiwandi', name: 'Bhiwandi', state: 'Maharashtra', region: 'West', tier: 2, lat: 19.2813, lon: 73.0483, industries: ['Mega Warehousing', 'E-Commerce', 'Powerlooms'], demandScore: 92, hubCostInr: 840000 },
  { id: 'pune', name: 'Pune', state: 'Maharashtra', region: 'West', tier: 1, lat: 18.5204, lon: 73.8567, industries: ['Auto Components', 'IT Hardware', 'Machinery'], demandScore: 91, hubCostInr: 1050000, ghat: true, hasRailHub: true, hasAirport: true },
  { id: 'nashik', name: 'Nashik', state: 'Maharashtra', region: 'West', tier: 2, lat: 19.9975, lon: 73.7898, industries: ['Grapes & Onions', 'Auto Parts', 'Cold Chain'], demandScore: 72, hubCostInr: 620000, ghat: true, hasRailHub: true },
  { id: 'aurangabad', name: 'Aurangabad', state: 'Maharashtra', region: 'West', tier: 2, lat: 19.8762, lon: 75.3433, industries: ['Auto Ancillaries', 'Pharma', 'Beverages'], demandScore: 69, hubCostInr: 580000, hasRailHub: true },
  { id: 'solapur', name: 'Solapur', state: 'Maharashtra', region: 'West', tier: 3, lat: 17.6599, lon: 75.9064, industries: ['Terry Towels', 'Cotton', 'Sugar'], demandScore: 62, hubCostInr: 500000, hasRailHub: true },
  { id: 'kolhapur', name: 'Kolhapur', state: 'Maharashtra', region: 'West', tier: 2, lat: 16.7050, lon: 74.2433, industries: ['Foundries', 'Jaggery & Sugar', 'Footwear'], demandScore: 67, hubCostInr: 560000 },
  { id: 'satara', name: 'Satara', state: 'Maharashtra', region: 'West', tier: 3, lat: 17.6805, lon: 74.0183, industries: ['Strawberries & Agro', 'Wind Parts', 'Sugar'], demandScore: 55, hubCostInr: 460000, ghat: true },
  { id: 'sangli', name: 'Sangli', state: 'Maharashtra', region: 'West', tier: 3, lat: 16.8524, lon: 74.5815, industries: ['Turmeric', 'Grapes', 'Sugar'], demandScore: 56, hubCostInr: 460000 },
  { id: 'ratnagiri', name: 'Ratnagiri', state: 'Maharashtra', region: 'West', tier: 3, lat: 16.9902, lon: 73.3120, industries: ['Alphonso Mangoes', 'Seafood', 'Konkan Cargo'], demandScore: 53, hubCostInr: 450000, coastal: true, ghat: true },
  { id: 'nagpur', name: 'Nagpur', state: 'Maharashtra', region: 'West', tier: 2, lat: 21.1458, lon: 79.0882, industries: ['Oranges', 'Zero-Mile Hub', 'Steel'], demandScore: 86, hubCostInr: 740000, hasRailHub: true, hasAirport: true },
  { id: 'amravati', name: 'Amravati', state: 'Maharashtra', region: 'West', tier: 3, lat: 20.9374, lon: 77.7796, industries: ['Cotton', 'Textiles', 'Pulses'], demandScore: 57, hubCostInr: 470000 },
  { id: 'akola', name: 'Akola', state: 'Maharashtra', region: 'West', tier: 3, lat: 20.7002, lon: 77.0082, industries: ['Cotton', 'Dal Mills', 'Oilseeds'], demandScore: 55, hubCostInr: 450000 },
  { id: 'jalgaon', name: 'Jalgaon', state: 'Maharashtra', region: 'West', tier: 3, lat: 21.0077, lon: 75.5626, industries: ['Bananas', 'Pipes & Plastics', 'Cotton'], demandScore: 59, hubCostInr: 480000, hasRailHub: true },
  { id: 'nanded', name: 'Nanded', state: 'Maharashtra', region: 'West', tier: 3, lat: 19.1383, lon: 77.3210, industries: ['Grain', 'Cotton', 'Pilgrim Travel'], demandScore: 56, hubCostInr: 460000 },
  { id: 'panaji', name: 'Panaji', state: 'Goa', region: 'West', tier: 3, lat: 15.4909, lon: 73.8278, industries: ['Tourism', 'Pharma', 'Beverages'], demandScore: 64, hubCostInr: 580000, coastal: true, ghat: true, hasAirport: true },
  { id: 'vasco', name: 'Vasco da Gama', state: 'Goa', region: 'West', tier: 3, lat: 15.3982, lon: 73.8113, industries: ['Mormugao Port', 'Iron Ore', 'Shipyard'], demandScore: 66, hubCostInr: 560000, coastal: true, isPort: true, hasRailHub: true },

  // ===================== GUJARAT (West) =====================
  { id: 'ahmedabad', name: 'Ahmedabad', state: 'Gujarat', region: 'West', tier: 1, lat: 23.0225, lon: 72.5714, industries: ['Textiles', 'Pharma', 'Auto Parts'], demandScore: 93, hubCostInr: 1080000, hasRailHub: true, hasAirport: true },
  { id: 'gandhinagar', name: 'Gandhinagar', state: 'Gujarat', region: 'West', tier: 3, lat: 23.2156, lon: 72.6369, industries: ['Electronics', 'FMCG', 'Corporate Travel'], demandScore: 61, hubCostInr: 520000 },
  { id: 'anand', name: 'Anand', state: 'Gujarat', region: 'West', tier: 3, lat: 22.5645, lon: 72.9289, industries: ['Amul Dairy', 'Cold Chain', 'Agro Goods'], demandScore: 63, hubCostInr: 500000 },
  { id: 'mehsana', name: 'Mehsana', state: 'Gujarat', region: 'West', tier: 3, lat: 23.5880, lon: 72.3693, industries: ['Dairy', 'Oil & Gas', 'Cumin Spices'], demandScore: 60, hubCostInr: 490000 },
  { id: 'vadodara', name: 'Vadodara', state: 'Gujarat', region: 'West', tier: 2, lat: 22.3072, lon: 73.1812, industries: ['Chemicals', 'Power Equip', 'Pharma'], demandScore: 76, hubCostInr: 660000, hasRailHub: true },
  { id: 'bharuch', name: 'Bharuch', state: 'Gujarat', region: 'West', tier: 3, lat: 21.7051, lon: 72.9959, industries: ['Petrochemicals', 'Ankleshwar Pharma', 'Industrial'], demandScore: 70, hubCostInr: 540000, coastal: true },
  { id: 'surat', name: 'Surat', state: 'Gujarat', region: 'West', tier: 2, lat: 21.1702, lon: 72.8311, industries: ['Synthetic Fabrics', 'Diamond Parcels', 'Chemicals'], demandScore: 89, hubCostInr: 820000, coastal: true, hasRailHub: true, hasAirport: true },
  { id: 'rajkot', name: 'Rajkot', state: 'Gujarat', region: 'West', tier: 2, lat: 22.3039, lon: 70.8022, industries: ['Machine Tools', 'Castings', 'Agro Oil'], demandScore: 71, hubCostInr: 600000, hasRailHub: true },
  { id: 'morbi', name: 'Morbi', state: 'Gujarat', region: 'West', tier: 2, lat: 22.8173, lon: 70.8377, industries: ['Ceramic Tiles', 'Sanitaryware', 'Wall Clocks'], demandScore: 78, hubCostInr: 590000 },
  { id: 'jamnagar', name: 'Jamnagar', state: 'Gujarat', region: 'West', tier: 2, lat: 22.4707, lon: 70.0577, industries: ['Refinery Cargo', 'Brass Parts', 'Petrochem'], demandScore: 74, hubCostInr: 610000, coastal: true },
  { id: 'junagadh', name: 'Junagadh', state: 'Gujarat', region: 'West', tier: 3, lat: 21.5222, lon: 70.4579, industries: ['Groundnuts', 'Kesar Mangoes', 'Agro'], demandScore: 54, hubCostInr: 450000 },
  { id: 'bhavnagar', name: 'Bhavnagar', state: 'Gujarat', region: 'West', tier: 3, lat: 21.7645, lon: 72.1519, industries: ['Steel Scrap', 'Cotton', 'Port Cargo'], demandScore: 59, hubCostInr: 490000, coastal: true, isPort: true },
  { id: 'gandhidham', name: 'Gandhidham (Kandla)', state: 'Gujarat', region: 'West', tier: 2, lat: 23.0753, lon: 70.1337, industries: ['Kandla Port', 'Timber', 'Edible Oil'], demandScore: 80, hubCostInr: 680000, coastal: true, hasRailHub: true, isPort: true },
  { id: 'mundra', name: 'Mundra', state: 'Gujarat', region: 'West', tier: 2, lat: 22.8395, lon: 69.7213, industries: ['Mega Port Cargo', 'Coal & Containers', 'Edible Oil'], demandScore: 88, hubCostInr: 780000, coastal: true, hasRailHub: true, isPort: true },
  { id: 'bhuj', name: 'Bhuj', state: 'Gujarat', region: 'West', tier: 3, lat: 23.2420, lon: 69.6669, industries: ['Handicrafts', 'Salt', 'Rann Tourism'], demandScore: 56, hubCostInr: 470000 },

  // ===================== NORTH INDIA (Delhi, HR, PB, UK, HP, J&K, Ladakh, UP, RJ) =====================
  { id: 'delhi', name: 'New Delhi', state: 'Delhi NCR', region: 'North', tier: 1, lat: 28.6139, lon: 77.2090, industries: ['E-Commerce', 'Apparel', 'Consumer Goods'], demandScore: 100, hubCostInr: 1450000, hasRailHub: true, hasAirport: true },
  { id: 'noida', name: 'Noida', state: 'Uttar Pradesh', region: 'North', tier: 2, lat: 28.5355, lon: 77.3910, industries: ['Electronics', 'Mobile Phones', 'FMCG'], demandScore: 89, hubCostInr: 880000 },
  { id: 'ghaziabad', name: 'Ghaziabad', state: 'Uttar Pradesh', region: 'North', tier: 2, lat: 28.6692, lon: 77.4538, industries: ['Steel', 'FMCG', 'Industrial Parts'], demandScore: 77, hubCostInr: 660000, hasRailHub: true },
  { id: 'gurugram', name: 'Gurugram', state: 'Haryana', region: 'North', tier: 2, lat: 28.4595, lon: 77.0266, industries: ['Automobiles', 'E-Commerce', 'Corporate Travel'], demandScore: 90, hubCostInr: 920000 },
  { id: 'faridabad', name: 'Faridabad', state: 'Haryana', region: 'North', tier: 2, lat: 28.4089, lon: 77.3178, industries: ['Tractors & Engg', 'Auto Parts', 'Packaging'], demandScore: 78, hubCostInr: 680000 },
  { id: 'rohtak', name: 'Rohtak', state: 'Haryana', region: 'North', tier: 3, lat: 28.8955, lon: 76.6066, industries: ['Fasteners', 'Agro Goods', 'Retail'], demandScore: 58, hubCostInr: 470000 },
  { id: 'panipat', name: 'Panipat', state: 'Haryana', region: 'North', tier: 3, lat: 29.3909, lon: 76.9635, industries: ['Handloom', 'Refinery Cargo', 'Blankets'], demandScore: 67, hubCostInr: 520000 },
  { id: 'ambala', name: 'Ambala', state: 'Haryana', region: 'North', tier: 3, lat: 30.3782, lon: 76.7767, industries: ['Lab Instruments', 'Highway Hub', 'Textiles'], demandScore: 64, hubCostInr: 510000, hasRailHub: true },
  { id: 'hisar', name: 'Hisar', state: 'Haryana', region: 'North', tier: 3, lat: 29.1492, lon: 75.7217, industries: ['Steel', 'Cotton', 'Dairy'], demandScore: 56, hubCostInr: 460000 },
  { id: 'chandigarh', name: 'Chandigarh', state: 'Chandigarh', region: 'North', tier: 2, lat: 30.7333, lon: 76.7794, industries: ['Pharma', 'Retail', 'Tourism'], demandScore: 77, hubCostInr: 720000, hasRailHub: true, hasAirport: true },
  { id: 'ludhiana', name: 'Ludhiana', state: 'Punjab', region: 'North', tier: 2, lat: 30.9010, lon: 75.8573, industries: ['Woollens', 'Bicycles', 'Agro Tools'], demandScore: 80, hubCostInr: 680000, hasRailHub: true },
  { id: 'amritsar', name: 'Amritsar', state: 'Punjab', region: 'North', tier: 2, lat: 31.6340, lon: 74.8723, industries: ['Grain', 'Textiles', 'Pilgrim Travel'], demandScore: 70, hubCostInr: 600000, hasRailHub: true, hasAirport: true },
  { id: 'jalandhar', name: 'Jalandhar', state: 'Punjab', region: 'North', tier: 3, lat: 31.3260, lon: 75.5762, industries: ['Sports Goods', 'Leather', 'Hand Tools'], demandScore: 66, hubCostInr: 520000 },
  { id: 'patiala', name: 'Patiala', state: 'Punjab', region: 'North', tier: 3, lat: 30.3398, lon: 76.3869, industries: ['Agro Goods', 'Footwear', 'Retail'], demandScore: 56, hubCostInr: 460000 },
  { id: 'bathinda', name: 'Bathinda', state: 'Punjab', region: 'North', tier: 3, lat: 30.2110, lon: 74.9455, industries: ['Fertilizers', 'Refinery', 'Cotton'], demandScore: 61, hubCostInr: 490000, hasRailHub: true },
  { id: 'dehradun', name: 'Dehradun', state: 'Uttarakhand', region: 'North', tier: 3, lat: 30.3165, lon: 78.0322, industries: ['Pharma', 'Basmati Rice', 'Tourism'], demandScore: 64, hubCostInr: 560000, ghat: true, hasAirport: true },
  { id: 'haridwar', name: 'Haridwar', state: 'Uttarakhand', region: 'North', tier: 3, lat: 29.9457, lon: 78.1642, industries: ['FMCG', 'Pharma', 'Pilgrim Travel'], demandScore: 68, hubCostInr: 540000, hasRailHub: true },
  { id: 'haldwani', name: 'Haldwani', state: 'Uttarakhand', region: 'North', tier: 3, lat: 29.2183, lon: 79.5130, industries: ['Timber', 'Kumaon Produce', 'Retail Hub'], demandScore: 58, hubCostInr: 470000, ghat: true },
  { id: 'shimla', name: 'Shimla', state: 'Himachal Pradesh', region: 'North', tier: 3, lat: 31.1048, lon: 77.1734, industries: ['Apples', 'Tourism', 'Cold Chain'], demandScore: 58, hubCostInr: 540000, ghat: true },
  { id: 'dharamshala', name: 'Dharamshala', state: 'Himachal Pradesh', region: 'North', tier: 3, lat: 32.2190, lon: 76.3234, industries: ['Kangra Tea', 'Tourism', 'Hill Goods'], demandScore: 52, hubCostInr: 470000, ghat: true },
  { id: 'jammu', name: 'Jammu', state: 'Jammu & Kashmir', region: 'North', tier: 2, lat: 32.7266, lon: 74.8570, industries: ['Dry Fruits', 'Pilgrim Travel', 'FMCG Supply'], demandScore: 67, hubCostInr: 580000, ghat: true, hasRailHub: true, hasAirport: true },
  { id: 'srinagar', name: 'Srinagar', state: 'Jammu & Kashmir', region: 'North', tier: 2, lat: 34.0837, lon: 74.7973, industries: ['Apples & Saffron', 'Handicrafts', 'Tourism'], demandScore: 63, hubCostInr: 620000, ghat: true, hasAirport: true },
  { id: 'leh', name: 'Leh', state: 'Ladakh', region: 'North', tier: 3, lat: 34.1526, lon: 77.5771, industries: ['High-Altitude Supply', 'Tourism', 'Defence Parts'], demandScore: 52, hubCostInr: 590000, ghat: true, hasAirport: true },

  // Uttar Pradesh
  { id: 'lucknow', name: 'Lucknow', state: 'Uttar Pradesh', region: 'North', tier: 2, lat: 26.8467, lon: 80.9462, industries: ['FMCG', 'Textiles', 'Govt Supply'], demandScore: 82, hubCostInr: 720000, hasRailHub: true, hasAirport: true },
  { id: 'kanpur', name: 'Kanpur', state: 'Uttar Pradesh', region: 'North', tier: 2, lat: 26.4499, lon: 80.3319, industries: ['Leather', 'Chemicals', 'Textiles'], demandScore: 76, hubCostInr: 640000, hasRailHub: true },
  { id: 'agra', name: 'Agra', state: 'Uttar Pradesh', region: 'North', tier: 2, lat: 27.1767, lon: 78.0081, industries: ['Footwear', 'Tourism', 'Cold Storage'], demandScore: 74, hubCostInr: 620000, hasRailHub: true },
  { id: 'varanasi', name: 'Varanasi', state: 'Uttar Pradesh', region: 'North', tier: 2, lat: 25.3176, lon: 82.9739, industries: ['Silk', 'Pilgrim Travel', 'Agro Goods'], demandScore: 73, hubCostInr: 600000, hasRailHub: true, hasAirport: true },
  { id: 'prayagraj', name: 'Prayagraj', state: 'Uttar Pradesh', region: 'North', tier: 3, lat: 25.4358, lon: 81.8463, industries: ['Agro Goods', 'Retail', 'Pilgrim Hub'], demandScore: 63, hubCostInr: 510000, hasRailHub: true },
  { id: 'meerut', name: 'Meerut', state: 'Uttar Pradesh', region: 'North', tier: 3, lat: 28.9845, lon: 77.7064, industries: ['Sports Goods', 'Sugar', 'Instruments'], demandScore: 63, hubCostInr: 500000 },
  { id: 'bareilly', name: 'Bareilly', state: 'Uttar Pradesh', region: 'North', tier: 3, lat: 28.3670, lon: 79.4304, industries: ['Furniture', 'Agro', 'Sugar'], demandScore: 57, hubCostInr: 460000 },
  { id: 'aligarh', name: 'Aligarh', state: 'Uttar Pradesh', region: 'North', tier: 3, lat: 27.8974, lon: 78.0880, industries: ['Locks & Hardware', 'Dairy', 'Brass'], demandScore: 56, hubCostInr: 450000 },
  { id: 'moradabad', name: 'Moradabad', state: 'Uttar Pradesh', region: 'North', tier: 3, lat: 28.8386, lon: 78.7733, industries: ['Brass Handicrafts', 'Paper', 'Agro'], demandScore: 60, hubCostInr: 480000 },
  { id: 'gorakhpur', name: 'Gorakhpur', state: 'Uttar Pradesh', region: 'North', tier: 3, lat: 26.7606, lon: 83.3732, industries: ['Fertilizers', 'Sugar', 'Border Trade'], demandScore: 60, hubCostInr: 480000, hasRailHub: true },
  { id: 'jhansi', name: 'Jhansi', state: 'Uttar Pradesh', region: 'North', tier: 3, lat: 25.4484, lon: 78.5685, industries: ['Highway Junction', 'Cement', 'Granite'], demandScore: 64, hubCostInr: 500000, hasRailHub: true },
  { id: 'ayodhya', name: 'Ayodhya', state: 'Uttar Pradesh', region: 'North', tier: 3, lat: 26.7922, lon: 82.1998, industries: ['Pilgrim Travel', 'FMCG', 'Tourism'], demandScore: 70, hubCostInr: 540000, hasAirport: true },

  // Rajasthan
  { id: 'jaipur', name: 'Jaipur', state: 'Rajasthan', region: 'North', tier: 2, lat: 26.9124, lon: 75.7873, industries: ['Handicrafts', 'Marble', 'Tourism'], demandScore: 84, hubCostInr: 740000, hasRailHub: true, hasAirport: true },
  { id: 'jodhpur', name: 'Jodhpur', state: 'Rajasthan', region: 'North', tier: 2, lat: 26.2389, lon: 73.0243, industries: ['Furniture', 'Spices', 'Sandstone'], demandScore: 66, hubCostInr: 560000, hasRailHub: true },
  { id: 'udaipur', name: 'Udaipur', state: 'Rajasthan', region: 'North', tier: 3, lat: 24.5854, lon: 73.7125, industries: ['Marble', 'Tourism', 'Minerals'], demandScore: 65, hubCostInr: 550000 },
  { id: 'kota', name: 'Kota', state: 'Rajasthan', region: 'North', tier: 3, lat: 25.2138, lon: 75.8648, industries: ['Chemicals', 'Grain', 'Passenger Hub'], demandScore: 60, hubCostInr: 490000, hasRailHub: true },
  { id: 'ajmer', name: 'Ajmer', state: 'Rajasthan', region: 'North', tier: 3, lat: 26.4499, lon: 74.6399, industries: ['Granite', 'Pilgrim Travel', 'Passenger Hub'], demandScore: 60, hubCostInr: 490000 },
  { id: 'bikaner', name: 'Bikaner', state: 'Rajasthan', region: 'North', tier: 3, lat: 28.0229, lon: 73.3119, industries: ['Snacks & Namkeen', 'Wool', 'Gypsum'], demandScore: 58, hubCostInr: 470000 },
  { id: 'alwar', name: 'Alwar', state: 'Rajasthan', region: 'North', tier: 3, lat: 27.5530, lon: 76.6346, industries: ['Mustard Oil', 'Auto Parts', 'Dairy'], demandScore: 57, hubCostInr: 460000 },
  { id: 'jaisalmer', name: 'Jaisalmer', state: 'Rajasthan', region: 'North', tier: 3, lat: 26.9157, lon: 70.9083, industries: ['Desert Tourism', 'Solar Equip', 'Sandstone'], demandScore: 50, hubCostInr: 450000 },

  // ===================== CENTRAL & EAST INDIA =====================
  { id: 'bhopal', name: 'Bhopal', state: 'Madhya Pradesh', region: 'Central', tier: 2, lat: 23.2599, lon: 77.4126, industries: ['Heavy Electricals', 'Agro Produce', 'Passenger Hub'], demandScore: 70, hubCostInr: 600000, hasRailHub: true, hasAirport: true },
  { id: 'indore', name: 'Indore', state: 'Madhya Pradesh', region: 'Central', tier: 2, lat: 22.7196, lon: 75.8577, industries: ['Soybean', 'Pharma', 'E-Commerce'], demandScore: 84, hubCostInr: 720000, hasRailHub: true, hasAirport: true },
  { id: 'jabalpur', name: 'Jabalpur', state: 'Madhya Pradesh', region: 'Central', tier: 3, lat: 23.1815, lon: 79.9864, industries: ['Defence Parts', 'Timber', 'Grain'], demandScore: 60, hubCostInr: 490000, hasRailHub: true },
  { id: 'gwalior', name: 'Gwalior', state: 'Madhya Pradesh', region: 'Central', tier: 3, lat: 26.2183, lon: 78.1828, industries: ['Dairy', 'Stone', 'Auto Parts'], demandScore: 59, hubCostInr: 490000 },
  { id: 'ujjain', name: 'Ujjain', state: 'Madhya Pradesh', region: 'Central', tier: 3, lat: 23.1765, lon: 75.7885, industries: ['Soybean', 'Pilgrim Travel', 'Textiles'], demandScore: 60, hubCostInr: 480000 },
  { id: 'sagar', name: 'Sagar', state: 'Madhya Pradesh', region: 'Central', tier: 3, lat: 23.8388, lon: 78.7378, industries: ['Grain', 'Bidi & FMCG', 'Central Hub'], demandScore: 53, hubCostInr: 440000 },
  { id: 'rewa', name: 'Rewa', state: 'Madhya Pradesh', region: 'Central', tier: 3, lat: 24.5362, lon: 81.3037, industries: ['Cement', 'Solar Park', 'Limestone'], demandScore: 54, hubCostInr: 440000 },
  { id: 'raipur', name: 'Raipur', state: 'Chhattisgarh', region: 'Central', tier: 2, lat: 21.2514, lon: 81.6296, industries: ['Steel', 'Cement', 'Rice'], demandScore: 75, hubCostInr: 630000, hasRailHub: true, hasAirport: true },
  { id: 'bilaspur', name: 'Bilaspur', state: 'Chhattisgarh', region: 'Central', tier: 3, lat: 22.0797, lon: 82.1391, industries: ['Coal', 'Power Equip', 'Rice'], demandScore: 60, hubCostInr: 480000, hasRailHub: true },
  { id: 'durg_bhilai', name: 'Durg-Bhilai', state: 'Chhattisgarh', region: 'Central', tier: 3, lat: 21.1904, lon: 81.2849, industries: ['Steel Rails', 'Heavy Engg', 'Minerals'], demandScore: 69, hubCostInr: 520000, hasRailHub: true },
  { id: 'jagdalpur', name: 'Jagdalpur', state: 'Chhattisgarh', region: 'Central', tier: 3, lat: 19.0782, lon: 82.0216, industries: ['Iron Ore', 'Timber', 'Forest Produce'], demandScore: 52, hubCostInr: 450000, ghat: true },

  // East India
  { id: 'kolkata', name: 'Kolkata', state: 'West Bengal', region: 'East', tier: 1, lat: 22.5726, lon: 88.3639, industries: ['Port Cargo', 'Jute & Tea', 'FMCG'], demandScore: 94, hubCostInr: 1180000, coastal: true, hasRailHub: true, isPort: true, hasAirport: true },
  { id: 'howrah', name: 'Howrah', state: 'West Bengal', region: 'East', tier: 2, lat: 22.5958, lon: 88.2636, industries: ['Foundry Goods', 'Rail Hub', 'Hardware'], demandScore: 80, hubCostInr: 720000, hasRailHub: true },
  { id: 'durgapur', name: 'Durgapur', state: 'West Bengal', region: 'East', tier: 3, lat: 23.5204, lon: 87.3119, industries: ['Steel', 'Coal Equip', 'Cement'], demandScore: 62, hubCostInr: 500000, hasRailHub: true },
  { id: 'asansol', name: 'Asansol', state: 'West Bengal', region: 'East', tier: 3, lat: 23.6739, lon: 86.9524, industries: ['Coal', 'Steel', 'Heavy Machinery'], demandScore: 61, hubCostInr: 490000 },
  { id: 'siliguri', name: 'Siliguri', state: 'West Bengal', region: 'East', tier: 2, lat: 26.7271, lon: 88.3953, industries: ['Darjeeling Tea', 'Timber', 'NE Gateway'], demandScore: 74, hubCostInr: 610000, ghat: true, hasRailHub: true, hasAirport: true },
  { id: 'haldia', name: 'Haldia', state: 'West Bengal', region: 'East', tier: 3, lat: 22.0667, lon: 88.0698, industries: ['Petrochemicals', 'Edible Oil', 'Port Cargo'], demandScore: 71, hubCostInr: 560000, coastal: true, isPort: true },
  { id: 'kharagpur', name: 'Kharagpur', state: 'West Bengal', region: 'East', tier: 3, lat: 22.3460, lon: 87.2320, industries: ['Steel', 'Rail Parts', 'Industrial Hub'], demandScore: 59, hubCostInr: 470000, hasRailHub: true },
  { id: 'patna', name: 'Patna', state: 'Bihar', region: 'East', tier: 2, lat: 25.5941, lon: 85.1376, industries: ['Grain', 'FMCG', 'Retail'], demandScore: 74, hubCostInr: 620000, hasRailHub: true, hasAirport: true },
  { id: 'gaya', name: 'Gaya', state: 'Bihar', region: 'East', tier: 3, lat: 24.7914, lon: 85.0002, industries: ['Pilgrim Travel', 'Agro Goods', 'Cement'], demandScore: 55, hubCostInr: 450000 },
  { id: 'muzaffarpur', name: 'Muzaffarpur', state: 'Bihar', region: 'East', tier: 3, lat: 26.1197, lon: 85.3910, industries: ['Lychees & Agro', 'Textiles', 'FMCG'], demandScore: 56, hubCostInr: 460000 },
  { id: 'bhagalpur', name: 'Bhagalpur', state: 'Bihar', region: 'East', tier: 3, lat: 25.2425, lon: 86.9842, industries: ['Tussar Silk', 'Grain', 'Jute'], demandScore: 53, hubCostInr: 440000 },
  { id: 'darbhanga', name: 'Darbhanga', state: 'Bihar', region: 'East', tier: 3, lat: 26.1542, lon: 85.8918, industries: ['Makhana & Agro', 'Retail', 'Handicrafts'], demandScore: 51, hubCostInr: 430000 },
  { id: 'ranchi', name: 'Ranchi', state: 'Jharkhand', region: 'East', tier: 2, lat: 23.3441, lon: 85.3096, industries: ['Steel', 'Minerals', 'Heavy Parts'], demandScore: 67, hubCostInr: 560000, hasRailHub: true, hasAirport: true },
  { id: 'jamshedpur', name: 'Jamshedpur', state: 'Jharkhand', region: 'East', tier: 2, lat: 22.8046, lon: 86.2029, industries: ['Tata Steel', 'Heavy Trucks', 'Auto Parts'], demandScore: 81, hubCostInr: 680000, hasRailHub: true },
  { id: 'dhanbad', name: 'Dhanbad', state: 'Jharkhand', region: 'East', tier: 3, lat: 23.7957, lon: 86.4304, industries: ['Coking Coal', 'Mining Equip', 'Bulk Freight'], demandScore: 66, hubCostInr: 520000, hasRailHub: true },
  { id: 'bokaro', name: 'Bokaro', state: 'Jharkhand', region: 'East', tier: 3, lat: 23.6693, lon: 86.1511, industries: ['Steel Coils', 'Industrial Gas', 'Cement'], demandScore: 63, hubCostInr: 500000 },
  { id: 'bhubaneswar', name: 'Bhubaneswar', state: 'Odisha', region: 'East', tier: 2, lat: 20.2961, lon: 85.8245, industries: ['Minerals', 'Metals', 'Seafood'], demandScore: 74, hubCostInr: 640000, coastal: true, hasRailHub: true, hasAirport: true },
  { id: 'cuttack', name: 'Cuttack', state: 'Odisha', region: 'East', tier: 3, lat: 20.4625, lon: 85.8830, industries: ['FMCG', 'Wholesale Trade', 'Textiles'], demandScore: 62, hubCostInr: 490000 },
  { id: 'rourkela', name: 'Rourkela', state: 'Odisha', region: 'East', tier: 3, lat: 22.2604, lon: 84.8536, industries: ['Steel Plates', 'Iron Ore', 'Chemicals'], demandScore: 65, hubCostInr: 510000, hasRailHub: true },
  { id: 'paradip', name: 'Paradip', state: 'Odisha', region: 'East', tier: 3, lat: 20.3167, lon: 86.6085, industries: ['Port Iron Ore', 'Fertilizers', 'Petrochem'], demandScore: 74, hubCostInr: 580000, coastal: true, isPort: true, hasRailHub: true },
  { id: 'sambalpur', name: 'Sambalpur', state: 'Odisha', region: 'East', tier: 3, lat: 21.4669, lon: 83.9812, industries: ['Aluminium', 'Rice', 'Highway Hub'], demandScore: 58, hubCostInr: 470000 },

  // ===================== NORTHEAST INDIA =====================
  { id: 'guwahati', name: 'Guwahati', state: 'Assam', region: 'Northeast', tier: 2, lat: 26.1445, lon: 91.7362, industries: ['Assam Tea', 'Petrochemicals', 'NE Gateway'], demandScore: 78, hubCostInr: 680000, ghat: true, hasRailHub: true, hasAirport: true },
  { id: 'dibrugarh', name: 'Dibrugarh', state: 'Assam', region: 'Northeast', tier: 3, lat: 27.4728, lon: 94.9120, industries: ['Assam Tea', 'Oil & Gas', 'Timber'], demandScore: 60, hubCostInr: 520000, hasRailHub: true, hasAirport: true },
  { id: 'jorhat', name: 'Jorhat', state: 'Assam', region: 'Northeast', tier: 3, lat: 26.7509, lon: 94.2037, industries: ['Tea Research', 'Silk', 'Agro Goods'], demandScore: 54, hubCostInr: 470000 },
  { id: 'silchar', name: 'Silchar', state: 'Assam', region: 'Northeast', tier: 3, lat: 24.8333, lon: 92.7789, industries: ['Tea', 'Rice', 'Barak Valley Hub'], demandScore: 53, hubCostInr: 470000, ghat: true },
  { id: 'shillong', name: 'Shillong', state: 'Meghalaya', region: 'Northeast', tier: 3, lat: 25.5788, lon: 91.8933, industries: ['Tourism', 'Ginger & Spices', 'Cement'], demandScore: 56, hubCostInr: 500000, ghat: true },
  { id: 'agartala', name: 'Agartala', state: 'Tripura', region: 'Northeast', tier: 3, lat: 23.8315, lon: 91.2868, industries: ['Rubber', 'Bamboo', 'Border Trade'], demandScore: 54, hubCostInr: 480000, hasAirport: true },
  { id: 'imphal', name: 'Imphal', state: 'Manipur', region: 'Northeast', tier: 3, lat: 24.8170, lon: 93.9368, industries: ['Handloom', 'Agro', 'Retail Supply'], demandScore: 52, hubCostInr: 490000, ghat: true, hasAirport: true },
  { id: 'aizawl', name: 'Aizawl', state: 'Mizoram', region: 'Northeast', tier: 3, lat: 23.7271, lon: 92.7176, industries: ['Hill Produce', 'Bamboo', 'FMCG Supply'], demandScore: 48, hubCostInr: 470000, ghat: true },
  { id: 'kohima', name: 'Kohima', state: 'Nagaland', region: 'Northeast', tier: 3, lat: 25.6751, lon: 94.1086, industries: ['Handicrafts', 'Tourism', 'Hill Supply'], demandScore: 49, hubCostInr: 470000, ghat: true },
  { id: 'dimapur', name: 'Dimapur', state: 'Nagaland', region: 'Northeast', tier: 3, lat: 25.9091, lon: 93.7266, industries: ['Railhead Freight', 'Timber', 'FMCG'], demandScore: 55, hubCostInr: 490000, ghat: true, hasRailHub: true },
  { id: 'itanagar', name: 'Itanagar', state: 'Arunachal Pradesh', region: 'Northeast', tier: 3, lat: 27.0844, lon: 93.6053, industries: ['Timber', 'Hydro Parts', 'Retail Supply'], demandScore: 49, hubCostInr: 490000, ghat: true },
  { id: 'gangtok', name: 'Gangtok', state: 'Sikkim', region: 'Northeast', tier: 3, lat: 27.3389, lon: 88.6065, industries: ['Organic Pharma', 'Cardamom', 'Tourism'], demandScore: 53, hubCostInr: 520000, ghat: true },

  // ===================== ISLAND TERRITORIES =====================
  { id: 'port_blair', name: 'Port Blair', state: 'Andaman & Nicobar', region: 'Islands', tier: 3, lat: 11.6234, lon: 92.7265, industries: ['Island Supplies', 'Marine Cargo', 'Tourism'], demandScore: 60, hubCostInr: 720000, coastal: true, isPort: true, hasAirport: true },
  { id: 'kavaratti', name: 'Kavaratti', state: 'Lakshadweep', region: 'Islands', tier: 3, lat: 10.5593, lon: 72.6358, industries: ['Coir & Tuna', 'Island Cargo', 'Tourism'], demandScore: 46, hubCostInr: 680000, coastal: true, isPort: true },

  // ===================== EXPANDED INDUSTRIAL, PORT & DISTRICT HUBS =====================
  // Tamil Nadu & Kerala
  { id: 'ranipet', name: 'Ranipet', state: 'Tamil Nadu', region: 'South', tier: 3, lat: 12.9277, lon: 79.3330, industries: ['Auto Components', 'Leather', 'Chemicals'], demandScore: 68, hubCostInr: 520000 },
  { id: 'kumbakonam', name: 'Kumbakonam', state: 'Tamil Nadu', region: 'South', tier: 3, lat: 10.9617, lon: 79.3881, industries: ['Brassware', 'Delta Agro', 'Silk'], demandScore: 54, hubCostInr: 440000 },
  { id: 'pollachi', name: 'Pollachi', state: 'Tamil Nadu', region: 'South', tier: 3, lat: 10.6609, lon: 77.0048, industries: ['Coconut & Coir', 'Jaggery', 'Ghat Agro'], demandScore: 58, hubCostInr: 450000, ghat: true },
  { id: 'nagercoil', name: 'Nagercoil', state: 'Tamil Nadu', region: 'South', tier: 3, lat: 8.1833, lon: 77.4119, industries: ['Rubber', 'Wind Parts', 'Fisheries'], demandScore: 55, hubCostInr: 450000, coastal: true },
  { id: 'wayanad', name: 'Kalpetta (Wayanad)', state: 'Kerala', region: 'South', tier: 3, lat: 11.6085, lon: 76.0830, industries: ['Coffee & Pepper', 'Spices', 'Cold Chain'], demandScore: 53, hubCostInr: 460000, ghat: true },
  { id: 'pathanamthitta', name: 'Pathanamthitta', state: 'Kerala', region: 'South', tier: 3, lat: 9.2648, lon: 76.7870, industries: ['Natural Rubber', 'Spices', 'Pilgrim Travel'], demandScore: 52, hubCostInr: 450000, ghat: true },
  { id: 'vizhinjam', name: 'Vizhinjam Port', state: 'Kerala', region: 'South', tier: 2, lat: 8.3778, lon: 76.9936, industries: ['Deepwater Transshipment', 'Containers', 'Marine'], demandScore: 82, hubCostInr: 780000, coastal: true, isPort: true },

  // Karnataka, Telangana & Andhra Pradesh
  { id: 'kolar', name: 'Kolar', state: 'Karnataka', region: 'South', tier: 3, lat: 13.1363, lon: 78.1291, industries: ['EV Assembly', 'Dairy', 'Tomatoes'], demandScore: 63, hubCostInr: 490000 },
  { id: 'hassan', name: 'Hassan', state: 'Karnataka', region: 'South', tier: 3, lat: 13.0068, lon: 76.1004, industries: ['Coffee', 'Potatoes', 'Rail Freight'], demandScore: 57, hubCostInr: 470000, ghat: true, hasRailHub: true },
  { id: 'chikkamagaluru', name: 'Chikkamagaluru', state: 'Karnataka', region: 'South', tier: 3, lat: 13.3161, lon: 75.7720, industries: ['Arabica Coffee', 'Pepper', 'Tourism'], demandScore: 53, hubCostInr: 460000, ghat: true },
  { id: 'raichur', name: 'Raichur', state: 'Karnataka', region: 'South', tier: 3, lat: 16.2076, lon: 77.3463, industries: ['Cotton', 'Rice', 'Thermal Power'], demandScore: 58, hubCostInr: 470000, hasRailHub: true },
  { id: 'bidar', name: 'Bidar', state: 'Karnataka', region: 'South', tier: 3, lat: 17.9104, lon: 77.5199, industries: ['Pulses', 'Agro Goods', 'Bidri Craft'], demandScore: 52, hubCostInr: 440000 },
  { id: 'karwar', name: 'Karwar', state: 'Karnataka', region: 'South', tier: 3, lat: 14.8136, lon: 74.1297, industries: ['Coastal Port', 'Seafood', 'Konkan Rail'], demandScore: 58, hubCostInr: 490000, coastal: true, ghat: true, isPort: true, hasRailHub: true },
  { id: 'mahbubnagar', name: 'Mahbubnagar', state: 'Telangana', region: 'South', tier: 3, lat: 16.7488, lon: 78.0035, industries: ['Cotton', 'Seeds', 'Logistics Hub'], demandScore: 54, hubCostInr: 440000 },
  { id: 'adilabad', name: 'Adilabad', state: 'Telangana', region: 'South', tier: 3, lat: 19.6641, lon: 78.5320, industries: ['Cotton', 'Cement', 'Timber'], demandScore: 53, hubCostInr: 440000 },
  { id: 'chittoor', name: 'Chittoor', state: 'Andhra Pradesh', region: 'South', tier: 3, lat: 13.2172, lon: 79.1003, industries: ['Mango Pulp', 'Dairy', 'Auto Parts'], demandScore: 60, hubCostInr: 470000 },
  { id: 'eluru', name: 'Eluru', state: 'Andhra Pradesh', region: 'South', tier: 3, lat: 16.7107, lon: 81.0952, industries: ['Aquaculture', 'Rice', 'Carpets'], demandScore: 55, hubCostInr: 450000 },
  { id: 'machilipatnam', name: 'Machilipatnam', state: 'Andhra Pradesh', region: 'South', tier: 3, lat: 16.1809, lon: 81.1303, industries: ['Port Cargo', 'Kalamkari', 'Seafood'], demandScore: 57, hubCostInr: 480000, coastal: true, isPort: true },
  { id: 'srikakulam', name: 'Srikakulam', state: 'Andhra Pradesh', region: 'South', tier: 3, lat: 18.2949, lon: 83.8938, industries: ['Cashews', 'Pharma', 'Coastal Agro'], demandScore: 54, hubCostInr: 440000, coastal: true },

  // Maharashtra & Gujarat
  { id: 'ahmednagar', name: 'Ahilyanagar (Ahmednagar)', state: 'Maharashtra', region: 'West', tier: 3, lat: 19.0948, lon: 74.7480, industries: ['Sugar', 'Dairy', 'Auto Ancillaries'], demandScore: 62, hubCostInr: 490000 },
  { id: 'latur', name: 'Latur', state: 'Maharashtra', region: 'West', tier: 3, lat: 18.4088, lon: 76.5604, industries: ['Soybean', 'Pulses', 'Rail Coach Parts'], demandScore: 58, hubCostInr: 470000, hasRailHub: true },
  { id: 'chandrapur', name: 'Chandrapur', state: 'Maharashtra', region: 'West', tier: 3, lat: 19.9615, lon: 79.2961, industries: ['Coal', 'Cement', 'Thermal Power'], demandScore: 64, hubCostInr: 500000, hasRailHub: true },
  { id: 'dhule', name: 'Dhule', state: 'Maharashtra', region: 'West', tier: 3, lat: 20.9042, lon: 74.7749, industries: ['Cotton', 'Edible Oil', 'NH-52 Junction'], demandScore: 59, hubCostInr: 470000 },
  { id: 'vapi', name: 'Vapi', state: 'Gujarat', region: 'West', tier: 2, lat: 20.3893, lon: 72.9106, industries: ['Chemicals', 'Paper & Packaging', 'Pharma'], demandScore: 81, hubCostInr: 640000, hasRailHub: true },
  { id: 'valsad', name: 'Valsad', state: 'Gujarat', region: 'West', tier: 3, lat: 20.5992, lon: 72.9342, industries: ['Mangoes', 'Chemicals', 'Horticulture'], demandScore: 60, hubCostInr: 480000, coastal: true },
  { id: 'porbandar', name: 'Porbandar', state: 'Gujarat', region: 'West', tier: 3, lat: 21.6417, lon: 69.6293, industries: ['Soda Ash', 'Seafood', 'Port Cargo'], demandScore: 60, hubCostInr: 500000, coastal: true, isPort: true },
  { id: 'surendranagar', name: 'Surendranagar', state: 'Gujarat', region: 'West', tier: 3, lat: 22.7284, lon: 71.6370, industries: ['Cotton', 'Salt', 'Ceramics'], demandScore: 58, hubCostInr: 470000 },

  // North & Central
  { id: 'bhiwadi', name: 'Bhiwadi', state: 'Rajasthan', region: 'North', tier: 2, lat: 28.2096, lon: 76.8606, industries: ['Auto OEM', 'Steel', 'NCR Logistics'], demandScore: 80, hubCostInr: 640000 },
  { id: 'neemrana', name: 'Neemrana', state: 'Rajasthan', region: 'North', tier: 3, lat: 27.9889, lon: 76.3822, industries: ['Japanese Ind. Zone', 'Electronics', 'Auto'], demandScore: 69, hubCostInr: 540000 },
  { id: 'mathura', name: 'Mathura', state: 'Uttar Pradesh', region: 'North', tier: 3, lat: 27.4924, lon: 77.6737, industries: ['Refinery Fuel', 'Dairy', 'Pilgrim Travel'], demandScore: 68, hubCostInr: 530000, hasRailHub: true },
  { id: 'firozabad', name: 'Firozabad', state: 'Uttar Pradesh', region: 'North', tier: 3, lat: 27.1591, lon: 78.3957, industries: ['Glassware', 'Bottles', 'Packaging'], demandScore: 58, hubCostInr: 470000 },
  { id: 'saharanpur', name: 'Saharanpur', state: 'Uttar Pradesh', region: 'North', tier: 3, lat: 29.9680, lon: 77.5552, industries: ['Woodcraft', 'Sugar', 'Paper'], demandScore: 59, hubCostInr: 480000, hasRailHub: true },
  { id: 'ratlam', name: 'Ratlam', state: 'Madhya Pradesh', region: 'Central', tier: 3, lat: 23.3315, lon: 75.0367, industries: ['Rail Junction', 'Namkeen & Spices', 'Agro'], demandScore: 61, hubCostInr: 490000, hasRailHub: true },
  { id: 'dewas', name: 'Dewas', state: 'Madhya Pradesh', region: 'Central', tier: 3, lat: 22.9676, lon: 76.0534, industries: ['Pharma', 'Auto Parts', 'Soybean'], demandScore: 63, hubCostInr: 500000 },
  { id: 'satna', name: 'Satna', state: 'Madhya Pradesh', region: 'Central', tier: 3, lat: 24.6005, lon: 80.8322, industries: ['Cement', 'Limestone', 'Bulk Rail'], demandScore: 62, hubCostInr: 490000, hasRailHub: true },
  { id: 'singrauli', name: 'Singrauli', state: 'Madhya Pradesh', region: 'Central', tier: 3, lat: 24.1992, lon: 82.6645, industries: ['Thermal Coal', 'Power Equip', 'Bulk Freight'], demandScore: 64, hubCostInr: 510000, hasRailHub: true },
  { id: 'korba', name: 'Korba', state: 'Chhattisgarh', region: 'Central', tier: 3, lat: 22.3595, lon: 82.7501, industries: ['Aluminium', 'Coal', 'Heavy Power'], demandScore: 65, hubCostInr: 510000, hasRailHub: true },

  // East & Northeast
  { id: 'berhampur', name: 'Berhampur', state: 'Odisha', region: 'East', tier: 3, lat: 19.3150, lon: 84.7941, industries: ['Silk', 'Seafood', 'Coastal Trade'], demandScore: 56, hubCostInr: 460000, coastal: true },
  { id: 'balasore', name: 'Balasore', state: 'Odisha', region: 'East', tier: 3, lat: 21.4934, lon: 86.9135, industries: ['Aquaculture', 'Tyres', 'NH-16 Freight'], demandScore: 59, hubCostInr: 470000, coastal: true, hasRailHub: true },
  { id: 'puri', name: 'Puri', state: 'Odisha', region: 'East', tier: 3, lat: 19.8135, lon: 85.8312, industries: ['Pilgrim Travel', 'Seafood', 'Tourism'], demandScore: 58, hubCostInr: 460000, coastal: true },
  { id: 'tinsukia', name: 'Tinsukia', state: 'Assam', region: 'Northeast', tier: 3, lat: 27.4922, lon: 95.3468, industries: ['Assam Tea', 'Oil & Gas', 'NE Railhead'], demandScore: 58, hubCostInr: 500000, hasRailHub: true },
  { id: 'tezpur', name: 'Tezpur', state: 'Assam', region: 'Northeast', tier: 3, lat: 26.6528, lon: 92.7926, industries: ['Tea', 'Defence Supply', 'Agro Goods'], demandScore: 53, hubCostInr: 480000 },
  { id: 'bongaigaon', name: 'Bongaigaon', state: 'Assam', region: 'Northeast', tier: 3, lat: 26.5015, lon: 90.5580, industries: ['Refinery Fuel', 'Petrochem', 'Rail Gateway'], demandScore: 60, hubCostInr: 500000, hasRailHub: true },
];

const ENRICHED_RAW_CITIES: City[] = CITIES.map((c) => ({
  ...c,
  country: 'India',
  stateOrRegion: c.state,
}));

export const CITY_MAP: Record<string, City> = Object.fromEntries(ENRICHED_RAW_CITIES.map((c) => [c.id, c]));

export const REGION_ORDER: RegionName[] = ['South', 'West', 'North', 'Central', 'East', 'Northeast', 'Islands'];

export function getCitiesGroupedByState(): { state: string; region: RegionName; cities: City[] }[] {
  const map = new Map<string, { state: string; region: RegionName; cities: City[] }>();
  for (const city of ENRICHED_RAW_CITIES) {
    if (!map.has(city.state)) {
      map.set(city.state, { state: city.state, region: city.region, cities: [] });
    }
    map.get(city.state)!.cities.push(city);
  }
  return Array.from(map.values()).sort((a, b) => a.state.localeCompare(b.state));
}

// Haversine distance scaled by transport mode (road winding vs rail vs coastal sea vs straight air)
export function calculateRoadDistanceKm(fromCityId: string, toCityId: string, mode: TransportMode = 'road'): number {
  const a = CITY_MAP[fromCityId];
  const b = CITY_MAP[toCityId];
  if (!a || !b || a.id === b.id) return 0;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const s1 = Math.sin(dLat / 2);
  const s2 = Math.sin(dLon / 2);
  const h = s1 * s1 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * s2 * s2;
  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  const greatCircle = R * c;

  if (mode === 'air') return Math.max(120, Math.round(greatCircle * 1.04));
  if (mode === 'sea') return Math.max(180, Math.round(greatCircle * 1.38)); // coastal routing around peninsula
  if (mode === 'rail') return Math.max(80, Math.round(greatCircle * 1.18));
  const roadFactor = a.ghat || b.ghat ? 1.32 : 1.22;
  return Math.max(15, Math.round(greatCircle * roadFactor));
}

export function getCorridorHighway(fromCityId: string, toCityId: string, mode: TransportMode = 'road'): string {
  const a = CITY_MAP[fromCityId];
  const b = CITY_MAP[toCityId];
  if (!a || !b) return 'Corridor';
  if (mode === 'air') return 'DGCA Air Corridor';
  if (mode === 'sea') {
    if (a.lon < 76 && b.lon < 76) return 'Arabian Sea Coastal';
    if (a.lon >= 76 && b.lon >= 76) return 'Bay of Bengal Line';
    return 'Cape Comorin Sea Route';
  }
  if (mode === 'rail') {
    if ((a.region === 'West' && b.region === 'North') || (a.region === 'North' && b.region === 'West')) return 'WDFC Freight Line';
    if ((a.region === 'East' && b.region === 'North') || (a.region === 'North' && b.region === 'East')) return 'EDFC Freight Line';
    return 'IR Broad-Gauge Trunk';
  }

  const pair = new Set([a.id, b.id]);
  if (pair.has('mumbai') && pair.has('pune')) return 'Mumbai–Pune Expressway';
  if (pair.has('delhi') && pair.has('agra')) return 'Yamuna Expressway';
  if (pair.has('delhi') && pair.has('lucknow')) return 'Agra–Lucknow Exp.';
  if (pair.has('chennai') && pair.has('avadi')) return 'NH-48 / CTH Road';
  if (pair.has('chennai') && pair.has('sriperumbudur')) return 'NH-48 Industrial Belt';
  if (pair.has('chennai') && pair.has('bengaluru')) return 'NH-48 (Chennai–Blr)';
  if (pair.has('chennai') && pair.has('puducherry')) return 'ECR (East Coast Road)';
  if (pair.has('chennai') && pair.has('vellore')) return 'NH-48';
  if (pair.has('coimbatore') && pair.has('tiruppur')) return 'NH-544';
  if (pair.has('coimbatore') && pair.has('salem')) return 'NH-544';
  if (pair.has('delhi') && pair.has('noida')) return 'DND Flyway';
  if (pair.has('delhi') && pair.has('gurugram')) return 'NH-48 / Dwarka Exp.';
  if (pair.has('bengaluru') && pair.has('mysuru')) return 'NH-275 Expressway';
  if (pair.has('ahmedabad') && pair.has('vadodara')) return 'NE-1 Expressway';
  if (pair.has('mumbai') && pair.has('nagpur')) return 'Samruddhi Mahamarg';
  if (pair.has('mumbai') && pair.has('delhi')) return 'NE-4 Delhi–Mumbai Exp.';

  const avgLon = (a.lon + b.lon) / 2;
  const dLat = Math.abs(a.lat - b.lat);
  const dLon = Math.abs(a.lon - b.lon);

  if (dLat > dLon * 1.15) {
    if (avgLon < 75.2) return 'NH-66 (West Coast)';
    if (avgLon < 80.2) return 'NH-44 (North–South)';
    return 'NH-16 (East Coast)';
  }
  if (dLon > dLat * 1.15) {
    if ((a.lat + b.lat) / 2 > 24.5) return 'NH-27 (East–West)';
    if ((a.lat + b.lat) / 2 > 18.5) return 'NH-53 (Central)';
    return 'NH-48 / NH-65';
  }
  if ((a.region === 'West' && b.region === 'North') || (a.region === 'North' && b.region === 'West')) return 'NH-48 (Golden Quad)';
  if ((a.region === 'East' && b.region === 'South') || (a.region === 'South' && b.region === 'East')) return 'NH-16 (Golden Quad)';
  if (a.region === 'Northeast' || b.region === 'Northeast') return 'NH-27 (Assam Corridor)';
  return 'NH-44 / NH-48';
}

// Accurate SVG projection for India + Islands (viewBox 0 0 820 900)
export const MAP_VIEWBOX = { width: 820, height: 900 };

export function projectLatLon(lat: number, lon: number): { x: number; y: number } {
  const minLon = 66.8;
  const maxLon = 98.4;
  const maxLat = 37.8;
  const minLat = 5.4;
  // Equirectangular adjusted slightly by cos(22°) for accurate Indian proportions
  const x = 32 + ((lon - minLon) / (maxLon - minLon)) * 756;
  const y = 24 + ((maxLat - lat) / (maxLat - minLat)) * 852;
  return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)) };
}

// High-resolution accurate outline of India including J&K, Ladakh, HP, UK, full Northeast, Gujarat Kutch/Saurashtra, Konkan/Malabar, Kanyakumari
export const INDIA_MAINLAND_COORDS: [number, number][] = [
  // J&K & Ladakh Northern Crown
  [37.09, 74.68], [36.88, 75.55], [36.45, 76.10], [35.95, 76.78], [35.58, 77.65],
  [35.85, 78.62], [35.50, 79.42], [34.80, 79.88], [34.22, 79.22], [33.55, 79.55],
  [32.92, 79.25], [32.42, 78.82],
  // Himachal Pradesh & Uttarakhand
  [31.78, 78.95], [31.22, 79.12], [30.72, 79.85], [30.35, 80.58], [29.85, 80.85],
  [29.18, 80.32], [28.75, 80.12],
  // UP / Bihar / Nepal border
  [28.25, 81.10], [27.78, 82.05], [27.45, 82.85], [27.46, 83.95], [27.35, 84.72],
  [26.78, 85.45], [26.55, 86.25], [26.40, 87.22], [26.58, 88.14],
  // Sikkim
  [27.12, 88.08], [27.72, 88.15], [28.12, 88.42], [28.04, 88.88], [27.32, 88.94], [26.95, 89.22],
  // Bhutan border + Arunachal Pradesh
  [26.82, 89.82], [26.84, 90.85], [26.86, 91.68], [27.18, 91.98], [27.72, 92.35],
  [27.95, 93.15], [28.35, 94.05], [28.98, 94.85], [29.42, 95.88], [28.85, 96.72],
  [28.15, 97.38], [27.35, 97.08], [26.88, 96.18],
  // Nagaland / Manipur / Mizoram
  [26.48, 95.32], [25.68, 95.02], [24.85, 94.75], [24.12, 94.28], [23.62, 93.42],
  [22.85, 93.18], [22.02, 93.12], [21.95, 92.82], [22.62, 92.38],
  // Tripura / Assam / Meghalaya / Bangladesh border
  [23.78, 92.22], [23.02, 91.62], [23.45, 91.22], [24.12, 91.28], [24.48, 91.85],
  [24.92, 92.42], [25.18, 91.98], [25.18, 90.85], [25.25, 89.88], [25.92, 89.80],
  [26.32, 89.45], [26.18, 88.88], [25.55, 88.95], [24.85, 88.35], [24.15, 88.78],
  [23.22, 88.95], [22.42, 89.08], [21.72, 88.95],
  // West Bengal / Odisha Coast
  [21.62, 88.22], [21.64, 87.55], [21.18, 86.95], [20.72, 86.98], [20.28, 86.65],
  [19.78, 85.82], [19.22, 84.88],
  // Andhra Pradesh Coast
  [18.38, 84.12], [17.68, 83.28], [16.95, 82.38], [16.28, 81.25], [15.55, 80.22], [14.38, 80.15],
  // Tamil Nadu Coast to Kanyakumari
  [13.45, 80.32], [12.95, 80.28], [11.95, 79.86], [10.82, 79.88], [10.28, 79.82],
  [9.35, 79.32], [8.76, 78.20], [8.08, 77.54],
  // Kerala Malabar Coast
  [8.42, 76.95], [9.45, 76.32], [10.45, 76.02], [11.28, 75.75], [12.48, 74.98],
  // Karnataka & Goa Konkan Coast
  [12.92, 74.82], [13.92, 74.55], [14.82, 74.12], [15.48, 73.76],
  // Maharashtra Konkan Coast
  [16.32, 73.38], [17.62, 73.08], [18.92, 72.82], [19.85, 72.72], [20.42, 72.82],
  // Gujarat (South, Gulf of Khambhat, Saurashtra Peninsula, Gulf of Kutch, Rann)
  [21.15, 72.65], [21.75, 72.52], [22.28, 72.42], [21.65, 72.18],
  [20.72, 70.95], [21.48, 69.85], [22.38, 68.96], [22.88, 69.48], [22.95, 70.22],
  [22.82, 68.96], [23.62, 68.18], [24.28, 68.72], [24.42, 70.18],
  // Rajasthan / Punjab / J&K West Border
  [24.65, 71.15], [25.42, 70.25], [26.85, 69.62], [27.95, 70.48], [28.62, 71.95],
  [29.88, 73.35], [30.78, 74.18], [31.68, 74.52], [32.55, 74.68], [33.32, 74.15],
  [34.12, 73.75], [34.88, 74.08], [35.85, 73.82], [36.52, 73.88], [37.09, 74.68],
];

export const SRI_LANKA_COORDS: [number, number][] = [
  [9.82, 80.15], [9.15, 80.82], [8.15, 81.55], [7.25, 81.88],
  [6.12, 81.25], [5.95, 80.38], [6.95, 79.82], [8.25, 79.72],
  [9.35, 79.92], [9.82, 80.15],
];

export const ANDAMAN_COORDS: [number, number][][] = [
  [[13.62, 92.85], [13.15, 93.02], [12.35, 92.95], [11.52, 92.75], [11.58, 92.55], [12.65, 92.70], [13.62, 92.85]],
  [[10.85, 92.55], [10.48, 92.58], [10.52, 92.42], [10.85, 92.55]],
  [[9.22, 92.82], [9.05, 92.88], [9.08, 92.74], [9.22, 92.82]],
  [[8.02, 93.55], [7.02, 93.85], [6.78, 93.75], [7.42, 93.62], [8.02, 93.55]],
];

export const LAKSHADWEEP_ISLANDS: [number, number, number][] = [
  [11.12, 72.73, 2.2],
  [10.85, 72.18, 2.0],
  [10.56, 72.64, 2.8],
  [10.08, 73.63, 2.1],
  [8.28, 73.05, 2.4],
];

function coordsToPath(coords: [number, number][]): string {
  return (
    coords
      .map(([lat, lon], idx) => {
        const pt = projectLatLon(lat, lon);
        return `${idx === 0 ? 'M' : 'L'}${pt.x},${pt.y}`;
      })
      .join(' ') + ' Z'
  );
}

export const INDIA_MAINLAND_PATH = coordsToPath(INDIA_MAINLAND_COORDS);
export const SRI_LANKA_PATH = coordsToPath(SRI_LANKA_COORDS);
export const ANDAMAN_PATHS = ANDAMAN_COORDS.map(coordsToPath);
export const LAKSHADWEEP_DOTS = LAKSHADWEEP_ISLANDS.map(([lat, lon, r]) => ({
  ...projectLatLon(lat, lon),
  r,
}));

export const BACKDROP_HIGHWAYS: { name: string; points: string[]; tier?: 'primary' | 'secondary' }[] = (
  [
    // ===== PRIMARY NATIONAL HIGHWAYS & EXPRESSWAYS =====
    {
      name: 'GQ-West (NH-48)',
      tier: 'primary',
      points: [
        'delhi', 'gurugram', 'alwar', 'jaipur', 'ajmer', 'udaipur',
        'ahmedabad', 'anand', 'vadodara', 'bharuch', 'surat',
        'bhiwandi', 'thane', 'mumbai', 'navi_mumbai', 'pune',
        'satara', 'sangli', 'kolhapur', 'belagavi', 'hubballi',
        'davangere', 'tumakuru', 'bengaluru', 'hosur', 'krishnagiri',
        'vellore', 'kanchipuram', 'sriperumbudur', 'avadi', 'chennai',
      ],
    },
    {
      name: 'GQ-East (NH-16)',
      tier: 'primary',
      points: [
        'ennore', 'chennai', 'nellore', 'ongole', 'guntur', 'vijayawada',
        'rajahmundry', 'kakinada', 'visakhapatnam', 'bhubaneswar',
        'cuttack', 'kharagpur', 'howrah', 'kolkata',
      ],
    },
    {
      name: 'GQ-North (NH-19)',
      tier: 'primary',
      points: [
        'kolkata', 'howrah', 'durgapur', 'asansol', 'dhanbad',
        'gaya', 'varanasi', 'prayagraj', 'kanpur', 'agra', 'faridabad', 'delhi',
      ],
    },
    {
      name: 'NS-44',
      tier: 'primary',
      points: [
        'srinagar', 'jammu', 'amritsar', 'jalandhar', 'ludhiana',
        'ambala', 'panipat', 'delhi', 'faridabad', 'agra', 'gwalior',
        'jhansi', 'sagar', 'jabalpur', 'nagpur', 'nizamabad',
        'hyderabad', 'kurnool', 'anantapur', 'bengaluru', 'hosur',
        'krishnagiri', 'dharmapuri', 'salem', 'namakkal', 'karur',
        'dindigul', 'madurai', 'virudhunagar', 'tirunelveli', 'kanyakumari',
      ],
    },
    {
      name: 'EW-27',
      tier: 'primary',
      points: [
        'bhuj', 'mundra', 'gandhidham', 'morbi', 'rajkot', 'ahmedabad',
        'ujjain', 'indore', 'bhopal', 'jhansi', 'kanpur', 'lucknow',
        'ayodhya', 'gorakhpur', 'muzaffarpur', 'darbhanga', 'siliguri',
        'guwahati', 'dimapur', 'jorhat', 'dibrugarh',
      ],
    },
    {
      name: 'West Coast (NH-66)',
      tier: 'primary',
      points: [
        'mumbai', 'navi_mumbai', 'ratnagiri', 'panaji', 'vasco',
        'udupi', 'mangaluru', 'kasaragod', 'kannur', 'kozhikode',
        'malappuram', 'thrissur', 'kochi', 'alappuzha', 'kollam',
        'thiruvananthapuram', 'kanyakumari',
      ],
    },
    {
      name: 'Central-East (NH-53)',
      tier: 'primary',
      points: [
        'mumbai', 'bhiwandi', 'nashik', 'jalgaon', 'akola', 'amravati',
        'nagpur', 'durg_bhilai', 'raipur', 'sambalpur', 'rourkela',
        'jamshedpur', 'kharagpur', 'howrah',
      ],
    },
    {
      name: 'Grand Southern (NH-38 / NH-45)',
      tier: 'primary',
      points: [
        'chennai', 'villupuram', 'trichy', 'pudukkottai', 'madurai',
        'virudhunagar', 'sivakasi', 'tirunelveli', 'tuticorin',
      ],
    },
    {
      name: 'TN East Coast (ECR / NH-32)',
      tier: 'primary',
      points: [
        'chennai', 'puducherry', 'cuddalore', 'nagapattinam',
        'ramanathapuram', 'tuticorin', 'kanyakumari',
      ],
    },
    {
      name: 'Kochi-Chennai (NH-544)',
      tier: 'primary',
      points: [
        'kochi', 'thrissur', 'palakkad', 'coimbatore', 'tiruppur',
        'erode', 'salem', 'vellore',
      ],
    },

    // ===== SECONDARY REGIONAL & FEEDER HIGHWAYS =====
    // Tamil Nadu & Kerala
    { name: 'TN-Delta', tier: 'secondary', points: ['villupuram', 'puducherry', 'cuddalore'] },
    { name: 'TN-Cauvery', tier: 'secondary', points: ['trichy', 'thanjavur', 'nagapattinam'] },
    { name: 'TN-Madurai-East', tier: 'secondary', points: ['madurai', 'ramanathapuram'] },
    { name: 'TN-Madurai-Port', tier: 'secondary', points: ['madurai', 'tuticorin'] },
    { name: 'TN-Ghat-South', tier: 'secondary', points: ['dindigul', 'theni', 'kottayam', 'alappuzha'] },
    { name: 'TN-Theni-Madurai', tier: 'secondary', points: ['theni', 'madurai'] },
    { name: 'TN-Trichy-Dindigul', tier: 'secondary', points: ['trichy', 'dindigul'] },
    { name: 'TN-Trichy-Karur', tier: 'secondary', points: ['trichy', 'karur'] },
    { name: 'TN-Nilgiris', tier: 'secondary', points: ['coimbatore', 'ooty', 'mysuru'] },
    { name: 'KL-Kottayam', tier: 'secondary', points: ['kochi', 'kottayam', 'kollam'] },
    { name: 'TN-TVM-Link', tier: 'secondary', points: ['tirunelveli', 'thiruvananthapuram'] },
    { name: 'TN-Sivakasi-Link', tier: 'secondary', points: ['madurai', 'sivakasi'] },
    { name: 'TN-Kanchi-Villu', tier: 'secondary', points: ['kanchipuram', 'villupuram'] },
    { name: 'TN-Sriper-Ennore', tier: 'secondary', points: ['avadi', 'ennore'] },
    { name: 'TN-Dharma-Hosur', tier: 'secondary', points: ['dharmapuri', 'hosur'] },
    { name: 'TN-Salem-Erode', tier: 'secondary', points: ['erode', 'karur'] },

    // Karnataka, Andhra Pradesh & Telangana
    { name: 'KA-Blr-Mys', tier: 'secondary', points: ['bengaluru', 'mysuru', 'mangaluru'] },
    { name: 'KA-Malnad', tier: 'secondary', points: ['tumakuru', 'shivamogga', 'udupi'] },
    { name: 'KA-Davangere-Shiv', tier: 'secondary', points: ['davangere', 'shivamogga'] },
    { name: 'KA-Ballari', tier: 'secondary', points: ['hubballi', 'ballari', 'anantapur'] },
    { name: 'KA-Ballari-Dav', tier: 'secondary', points: ['davangere', 'ballari'] },
    { name: 'KA-Ballari-Kurnool', tier: 'secondary', points: ['ballari', 'kurnool'] },
    { name: 'KA-Vijayapura', tier: 'secondary', points: ['hubballi', 'vijayapura', 'solapur'] },
    { name: 'KA-Kalaburagi', tier: 'secondary', points: ['vijayapura', 'kalaburagi', 'hyderabad'] },
    { name: 'KA-Goa-Link', tier: 'secondary', points: ['belagavi', 'panaji'] },
    { name: 'KA-Hubli-Goa', tier: 'secondary', points: ['hubballi', 'vasco'] },
    { name: 'AP-Rayalaseema', tier: 'secondary', points: ['chennai', 'tirupati', 'kadapa', 'kurnool'] },
    { name: 'AP-Tirupati-Links', tier: 'secondary', points: ['nellore', 'tirupati', 'vellore'] },
    { name: 'AP-Kadapa-Anantapur', tier: 'secondary', points: ['kadapa', 'anantapur'] },
    { name: 'AP-Kadapa-Nellore', tier: 'secondary', points: ['kadapa', 'nellore'] },
    { name: 'TS-Warangal', tier: 'secondary', points: ['hyderabad', 'warangal', 'khammam', 'vijayawada'] },
    { name: 'TS-North', tier: 'secondary', points: ['warangal', 'karimnagar', 'nizamabad', 'nanded'] },
    { name: 'TS-Hyd-Karim', tier: 'secondary', points: ['hyderabad', 'karimnagar'] },
    { name: 'AP-Guntur-Khammam', tier: 'secondary', points: ['guntur', 'khammam'] },

    // Maharashtra & Gujarat
    { name: 'MH-Pune-Hyd', tier: 'secondary', points: ['pune', 'solapur', 'kalaburagi'] },
    { name: 'MH-Solapur-Nanded', tier: 'secondary', points: ['solapur', 'nanded', 'nagpur'] },
    { name: 'MH-Samruddhi', tier: 'secondary', points: ['pune', 'aurangabad', 'jalgaon'] },
    { name: 'MH-Aurang-Nanded', tier: 'secondary', points: ['aurangabad', 'nanded'] },
    { name: 'MH-Aurang-Nashik', tier: 'secondary', points: ['nashik', 'aurangabad'] },
    { name: 'MH-Kolhapur-Ratna', tier: 'secondary', points: ['kolhapur', 'ratnagiri'] },
    { name: 'MH-Pune-Ratna', tier: 'secondary', points: ['satara', 'ratnagiri'] },
    { name: 'GJ-North', tier: 'secondary', points: ['ahmedabad', 'gandhinagar', 'mehsana', 'udaipur'] },
    { name: 'GJ-Saurashtra', tier: 'secondary', points: ['ahmedabad', 'bhavnagar', 'junagadh', 'jamnagar', 'rajkot'] },
    { name: 'GJ-Bhavnagar-Rajkot', tier: 'secondary', points: ['bhavnagar', 'rajkot'] },
    { name: 'GJ-Jamnagar-Kutch', tier: 'secondary', points: ['jamnagar', 'gandhidham'] },
    { name: 'GJ-Mehsana-Kutch', tier: 'secondary', points: ['mehsana', 'morbi'] },
    { name: 'GJ-Surat-Nashik', tier: 'secondary', points: ['surat', 'nashik'] },

    // North India (NCR, HR, PB, HP, UK, JK, Ladakh, UP, RJ)
    { name: 'NCR-Ring', tier: 'secondary', points: ['gurugram', 'faridabad', 'noida', 'ghaziabad', 'delhi'] },
    { name: 'UP-Upper-Doab', tier: 'secondary', points: ['ghaziabad', 'meerut', 'haridwar', 'dehradun'] },
    { name: 'UK-Kumaon', tier: 'secondary', points: ['haridwar', 'haldwani', 'bareilly', 'lucknow'] },
    { name: 'UP-Moradabad', tier: 'secondary', points: ['ghaziabad', 'moradabad', 'haldwani'] },
    { name: 'UP-Aligarh', tier: 'secondary', points: ['ghaziabad', 'aligarh', 'agra'] },
    { name: 'UP-Aligarh-Bareilly', tier: 'secondary', points: ['aligarh', 'bareilly'] },
    { name: 'UP-Lucknow-Prayag', tier: 'secondary', points: ['lucknow', 'prayagraj'] },
    { name: 'UP-Ayodhya-Varanasi', tier: 'secondary', points: ['ayodhya', 'varanasi'] },
    { name: 'UP-Kanpur-Jhansi', tier: 'secondary', points: ['kanpur', 'jhansi'] },
    { name: 'HR-West', tier: 'secondary', points: ['delhi', 'rohtak', 'hisar', 'bathinda', 'amritsar'] },
    { name: 'PB-Patiala', tier: 'secondary', points: ['ambala', 'patiala', 'ludhiana'] },
    { name: 'PB-Patiala-Bathinda', tier: 'secondary', points: ['patiala', 'bathinda'] },
    { name: 'HP-Shimla-Leh', tier: 'secondary', points: ['ambala', 'chandigarh', 'shimla', 'leh'] },
    { name: 'HP-Dharamshala', tier: 'secondary', points: ['jalandhar', 'dharamshala', 'jammu'] },
    { name: 'HP-Shimla-Dharam', tier: 'secondary', points: ['shimla', 'dharamshala'] },
    { name: 'LA-Srinagar-Leh', tier: 'secondary', points: ['srinagar', 'leh'] },
    { name: 'RJ-Marwar', tier: 'secondary', points: ['ajmer', 'jodhpur', 'jaisalmer'] },
    { name: 'RJ-Bikaner', tier: 'secondary', points: ['jodhpur', 'bikaner', 'hisar'] },
    { name: 'RJ-Thar', tier: 'secondary', points: ['jaisalmer', 'bikaner', 'bathinda'] },
    { name: 'RJ-Hadoti', tier: 'secondary', points: ['jaipur', 'kota', 'indore'] },
    { name: 'RJ-Udaipur-Kota', tier: 'secondary', points: ['udaipur', 'kota'] },

    // Central India (MP & CG)
    { name: 'MP-Vindhya', tier: 'secondary', points: ['sagar', 'jabalpur', 'rewa', 'prayagraj'] },
    { name: 'MP-Indore-Ujjain', tier: 'secondary', points: ['ahmedabad', 'ujjain', 'bhopal'] },
    { name: 'MP-Bhopal-Sagar', tier: 'secondary', points: ['bhopal', 'sagar'] },
    { name: 'CG-Bilaspur', tier: 'secondary', points: ['jabalpur', 'bilaspur', 'raipur'] },
    { name: 'CG-Bilaspur-Smb', tier: 'secondary', points: ['bilaspur', 'sambalpur'] },
    { name: 'CG-Bastar', tier: 'secondary', points: ['raipur', 'jagdalpur', 'visakhapatnam'] },
    { name: 'CG-Nagpur-Jag', tier: 'secondary', points: ['nagpur', 'jagdalpur'] },

    // East India (WB, BR, JH, OD)
    { name: 'BR-Ganga-North', tier: 'secondary', points: ['varanasi', 'patna', 'muzaffarpur', 'darbhanga', 'bhagalpur', 'siliguri'] },
    { name: 'BR-Patna-Gaya', tier: 'secondary', points: ['patna', 'gaya'] },
    { name: 'BR-Gorakhpur-Muz', tier: 'secondary', points: ['gorakhpur', 'muzaffarpur'] },
    { name: 'BR-Bhagalpur-Dgp', tier: 'secondary', points: ['bhagalpur', 'durgapur'] },
    { name: 'JH-Ranchi-Chain', tier: 'secondary', points: ['gaya', 'ranchi', 'bokaro', 'dhanbad'] },
    { name: 'JH-Ranchi-Jsr', tier: 'secondary', points: ['ranchi', 'jamshedpur'] },
    { name: 'WB-Haldia', tier: 'secondary', points: ['kolkata', 'haldia', 'kharagpur'] },
    { name: 'OD-Paradip', tier: 'secondary', points: ['bhubaneswar', 'paradip'] },
    { name: 'OD-Cuttack-Smb', tier: 'secondary', points: ['cuttack', 'sambalpur'] },
    { name: 'OD-Rourkela-Ranchi', tier: 'secondary', points: ['rourkela', 'ranchi'] },

    // Northeast India
    { name: 'NE-Sikkim', tier: 'secondary', points: ['siliguri', 'gangtok'] },
    { name: 'NE-Shillong-Barak', tier: 'secondary', points: ['guwahati', 'shillong', 'silchar', 'agartala'] },
    { name: 'NE-Mizoram', tier: 'secondary', points: ['silchar', 'aizawl'] },
    { name: 'NE-Manipur-Nagaland', tier: 'secondary', points: ['silchar', 'imphal', 'kohima', 'dimapur'] },
    { name: 'NE-Arunachal', tier: 'secondary', points: ['guwahati', 'itanagar', 'dibrugarh'] },
  ] as { name: string; points: string[]; tier: 'primary' | 'secondary' }[]
).map((h) => ({
  name: h.name,
  tier: h.tier,
  points: h.points.filter((id) => Boolean(CITY_MAP[id])),
}));

export const DRIVER_NAMES = [
  'Murugan S.', 'Rajesh Kumar', 'Harpreet Singh', 'Imran Khan', 'Karthik R.',
  'Suresh Nair', 'Prakash Patil', 'Deepak Yadav', 'Manoj Sharma', 'Vikram Reddy',
  'Arjun Deshmukh', 'Bala Krishnan', 'Satish Verma', 'Ramesh Gowda', 'Nikhil Joshi',
  'Farhan Sheikh', 'Anil Tiwari', 'Ganesh Pillai', 'Santosh Mishra', 'Dinesh Solanki',
  'Vignesh M.', 'Pankaj Chauhan', 'Kiran Hegde', 'Mohit Verma', 'Subash Chandra',
  'Ashok Thakur', 'Senthil Kumar', 'Naveen Rao', 'Raghavendra K.', 'Faisal Ansari',
  'Praveen Shetty', 'Rohan Kulkarni', 'Ajay Maurya', 'Siva Kumar', 'Harish Patel',
];

export const STATE_RTO_PREFIX: Record<string, string> = {
  'Tamil Nadu': 'TN',
  Puducherry: 'PY',
  Karnataka: 'KA',
  Kerala: 'KL',
  Telangana: 'TS',
  'Andhra Pradesh': 'AP',
  Maharashtra: 'MH',
  Gujarat: 'GJ',
  'Delhi NCR': 'DL',
  'Uttar Pradesh': 'UP',
  Haryana: 'HR',
  Rajasthan: 'RJ',
  Punjab: 'PB',
  Chandigarh: 'CH',
  Uttarakhand: 'UK',
  'Himachal Pradesh': 'HP',
  'Jammu & Kashmir': 'JK',
  Ladakh: 'LA',
  'Madhya Pradesh': 'MP',
  Chhattisgarh: 'CG',
  'West Bengal': 'WB',
  Bihar: 'BR',
  Jharkhand: 'JH',
  Odisha: 'OD',
  Assam: 'AS',
  Meghalaya: 'ML',
  Sikkim: 'SK',
  Nagaland: 'NL',
  Manipur: 'MN',
  Tripura: 'TR',
  Mizoram: 'MZ',
  'Arunachal Pradesh': 'AR',
  Goa: 'GA',
  'Andaman & Nicobar': 'AN',
  Lakshadweep: 'LD',
};

export const REGION_CENTROIDS: Partial<Record<RegionName, { lat: number; lon: number; radius: number }>> = {
  South: { lat: 13.0, lon: 78.2, radius: 135 },
  West: { lat: 20.6, lon: 73.2, radius: 118 },
  North: { lat: 28.5, lon: 77.2, radius: 138 },
  Central: { lat: 22.8, lon: 79.4, radius: 105 },
  East: { lat: 23.4, lon: 86.4, radius: 102 },
  Northeast: { lat: 25.8, lon: 92.6, radius: 78 },
  Islands: { lat: 11.2, lon: 82.6, radius: 95 },
};
