
import { useEffect, useState } from "react";

import Hero from "./Components/Hero";
import Services from "./Components/Services";
import HowItWorks from "./Components/HowItWorks";
import PackageSelection from "./Components/PackageSelection";
import VehicleSelection from "./Components/VehicleSelection";
import PriceCalculator from "./Components/PriceCalculator";
import BookingForm from "./Components/BookingForm";
import Footer from "./Components/Footer";
import Login from "./Components/Login";
import Register from "./Components/Register";
import Dashboard from "./Components/Dashboard";
import AdminDashboard from "./Components/AdminDashboard";
import Chatbot from "./Components/Chatbot";

function App() {
  const [currentHash, setCurrentHash] = useState(window.location.hash);

  const [selectedPackage, setSelectedPackage] = useState(null);
  const [selectedServices, setSelectedServices] = useState([]);
  const [selectedVehicle, setSelectedVehicle] = useState("pickup");
  const [moveSize, setMoveSize] = useState("medium");

  const [bookingDetails, setBookingDetails] = useState({
    distance: 10,
    floors: 2,
    workers: 3,
    estimatedCost: 0,
  });

  useEffect(() => {
    const handleHashChange = () => {
      setCurrentHash(window.location.hash);
    };

    window.addEventListener("hashchange", handleHashChange);

    return () => {
      window.removeEventListener("hashchange", handleHashChange);
    };
  }, []);

  let page;

  // LOGIN PAGE
  if (currentHash === "#login") {
    page = <Login />;
  }

  // REGISTER PAGE
  else if (currentHash === "#register") {
    page = <Register />;
  }

  // CUSTOMER / ADMIN DASHBOARD
  else if (currentHash === "#dashboard") {
    let user = null;

    try {
      user = JSON.parse(localStorage.getItem("user"));
    } catch (error) {
      user = null;
    }

    if (user?.role === "admin") {
      page = <AdminDashboard />;
    } else {
      page = <Dashboard />;
    }
  }

  // HOMEPAGE
  else {
    page = (
      <>
        <Hero />

        <Services />

        <HowItWorks />

        <PackageSelection
          selectedPackage={selectedPackage}
          setSelectedPackage={setSelectedPackage}
          selectedServices={selectedServices}
          setSelectedServices={setSelectedServices}
        />

        <VehicleSelection
          selectedVehicle={selectedVehicle}
          setSelectedVehicle={setSelectedVehicle}
          moveSize={moveSize}
          setMoveSize={setMoveSize}
        />

        <PriceCalculator
          selectedPackage={selectedPackage}
          selectedServices={selectedServices}
          selectedVehicle={selectedVehicle}
          moveSize={moveSize}
          onSummaryChange={setBookingDetails}
        />

        <BookingForm
          selectedPackage={selectedPackage}
          selectedServices={selectedServices}
          selectedVehicle={selectedVehicle}
          moveSize={moveSize}
          bookingDetails={bookingDetails}
          setBookingDetails={setBookingDetails}
        />

        <Footer />
      </>
    );
  }

  return (
    <>
      {page}
      <Chatbot />
    </>
  );
}

export default App;
