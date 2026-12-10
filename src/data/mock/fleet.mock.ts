import type { Driver, Vehicle } from "@/types/fleet";

export const mockDrivers: Driver[] = [
  { id: "drv-1", name: "Omar Khalid", phone: "+252 61 555 0101" },
  { id: "drv-2", name: "Mohamed Abdi", phone: "+252 61 555 0102" },
  { id: "drv-3", name: "Yusuf Noor", phone: "+252 61 555 0103" },
  { id: "drv-4", name: "Ali Ibrahim", phone: "+252 61 555 0104" },
  { id: "drv-5", name: "Sara Ali", phone: "+252 61 555 0105" },
];

export const mockVehicles: Vehicle[] = [
  { id: "veh-1", carName: "Toyota Hilux", plateNumber: "KAA 214L" },
  { id: "veh-2", carName: "Isuzu D-Max", plateNumber: "KBB 908M" },
  { id: "veh-3", carName: "Mitsubishi L200", plateNumber: "KCC 331P" },
  { id: "veh-4", carName: "Ford Ranger", plateNumber: "KDD 552Q" },
  { id: "veh-5", carName: "Nissan Patrol", plateNumber: "KEE 774R" },
];
