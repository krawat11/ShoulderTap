export const INDUSTRIES = [
  "Aerospace & Defence","Agriculture & AgTech","AI & Machine Learning","Automotive",
  "Battery & Energy Storage","Biotechnology","Clean Energy & Renewables","Construction & BuildTech",
  "Consumer Electronics","Cybersecurity","Data & Analytics","Drone Technology","EdTech",
  "Environmental & Sustainability","FinTech","Food & Beverage Tech","Gaming & Interactive",
  "Government & GovTech","Hardware Engineering","Healthcare & MedTech","Industrial Automation",
  "IoT & Smart Devices","Logistics & Supply Chain","Manufacturing","Maritime & Ocean Tech",
  "Materials Science","Mining & Extraction","Nanotechnology","Nuclear Technology","Pharmaceutical",
  "Quantum Computing","Renewable Energy","Robotics","Semiconductor","Space & Satellite",
  "Telecommunications","Transportation & Mobility","Wearable Technology","Other"
];

export const ROLES_LIST = [
  "Mechatronics Engineer","Mechanical Engineer","Electrical Engineer","Robotics Engineer",
  "Embedded Systems Engineer","Control Systems Engineer","Design Engineer","Manufacturing Engineer",
  "Automation Engineer","Systems Engineer","Hardware Engineer","Product Engineer",
  "R&D Engineer","Test Engineer","Quality Engineer","Firmware Engineer",
  "Software Engineer","Frontend Developer","Backend Developer","Full-Stack Developer",
  "DevOps Engineer","Data Engineer","Data Scientist","Machine Learning Engineer",
  "AI Research Scientist","Cloud Engineer","Security Engineer","Network Engineer",
  "UX Designer","UI Designer","Product Designer","Product Manager",
  "Project Manager","Business Analyst","Consultant","Operations Manager",
  "Supply Chain Analyst","Financial Analyst","Marketing Manager","Sales Executive",
  "Account Manager","Technical Writer","Research Assistant","Lab Technician",
  "Clinical Engineer","Biomedical Engineer","Chemical Engineer","Civil Engineer",
  "Environmental Engineer","Materials Engineer","Acoustic Engineer","Optical Engineer",
  "Graduate Engineer","Graduate Scheme","Intern / Placement","Apprenticeship","Other"
];

export const COUNTRIES = [
  "United Kingdom","United States","Germany","France","Netherlands","Sweden","Switzerland",
  "Canada","Australia","Japan","South Korea","Singapore","Ireland","Denmark","Norway","Finland",
  "Austria","Belgium","Czech Republic","Estonia","Hong Kong","Iceland","India","Israel","Italy",
  "Latvia","Lithuania","Luxembourg","Malaysia","Malta","Mexico","New Zealand","Philippines",
  "Poland","Portugal","Romania","Saudi Arabia","Spain","Taiwan","Thailand","Turkey",
  "United Arab Emirates","Vietnam","Other"
];

export const SIZES = [
  { l: "Startup", d: "1–50" },
  { l: "Small", d: "51–200" },
  { l: "Medium", d: "201–1k" },
  { l: "Large", d: "1k+" },
];

export function formatDate(d: string) {
  const dt = new Date(d);
  return (
    dt.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) +
    " · " +
    dt.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })
  );
}
