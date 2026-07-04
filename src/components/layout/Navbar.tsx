"use client"
import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { IonIcon } from "@ionic/react";
import { menuOutline } from "ionicons/icons";
import { closeOutline } from "ionicons/icons";
import { location } from "ionicons/icons"
import logo from "@/assets/ELocate-s.png"
import { getEmail, getUser, getUserName, handleLogout, isAuthenticated } from "@/utils/auth";
import { FiUser } from 'react-icons/fi';
import getLocation from "@/utils/getLocation";


interface NavItemProps {
  label: string;
}

const Header = () => {
  const [isNavbarActive, setIsNavbarActive] = useState(false);
  const [isHeaderActive, setIsHeaderActive] = useState(false);
  const [locations, setLocation] = useState('');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  const handleToggleDropdown = () => {
    setIsDropdownOpen(!isDropdownOpen);
  };

  useEffect(() => {
    document.documentElement.classList.remove('no-js');

    if (navigator.geolocation) {
      const options = {
        enableHighAccuracy: true,
        timeout: 5000,
        maximumAge: 0
      };

      navigator.geolocation.getCurrentPosition(
        (position) => {
          const lat = position.coords.latitude;
          const lon = position.coords.longitude;

          fetch(`https://api.mapbox.com/geocoding/v5/mapbox.places/${lon},${lat}.json?access_token=${process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN}`)
            .then(response => response.json())
            .then(data => {
              const city = data.features[0].context.find((context: { id: string | string[]; }) => context.id.includes('place')).text;
              const state = data.features[0].context.find((context: { id: string | string[]; }) => context.id.includes('region')).text;
              setLocation(`${city}, ${state}`);
            })
            .catch(error => {
              console.error('Error:', error);
            });
        },
        (error) => {
          console.error(error);
        },
        options
      );
    } else {
      console.error('Geolocation is not supported by this browser.');
    }
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 100) {
        setIsHeaderActive(true);
      } else {
        setIsHeaderActive(false);
      }
    };

    window.addEventListener("scroll", handleScroll);

    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

const user = getUser();

  const toggleNavbar = () => {
    setIsNavbarActive(!isNavbarActive);
  };

  return (
    <header className={`header ${isHeaderActive ? "active" : ""}`} data-header>
      <div className="container shadow-md">
        <Link href="/">
          <Image
            src={logo}
            alt="ELocate"
            width={100}
            height={100}
            className="logo ml-4 logo md:ml-16 "
          />
        </Link>

        <nav className={`fixed inset-y-0 right-0 z-40 bg-emerald-950 text-white w-72 transform transition-transform duration-300 ease-in-out md:static md:w-auto md:bg-transparent md:text-emerald-950 md:transform-none md:flex md:items-center ${isNavbarActive ? "translate-x-0" : "translate-x-full md:translate-x-0"}`}>
          <div className="flex items-center justify-between p-6 md:hidden">
            <Link href="/" className="font-bold text-xl">
              GreenCircuit
            </Link>
            <button onClick={toggleNavbar} className="text-3xl text-white">
              <IonIcon icon={closeOutline}></IonIcon>
            </button>
          </div>

          <ul className="flex flex-col md:flex-row md:items-center md:gap-6 p-6 md:p-0 font-medium">
            <NavItem label="Home" />
            <NavItem label="About" />
            <NavItem label="E-Facilities" />
            <NavItem label="Recycle" />
            <NavItem label="Education" />
            <NavItem label="Contactus" />
            <NavItem label="Rules" />
          </ul>
        </nav>

        <h1 className='font-montserrat font-bold text-xl ml-12 md:ml-4 md:text-2xl text-emerald-600 flex items-center gap-[1vh]'>
          <IonIcon icon={location} aria-hidden="true" role="img"></IonIcon>
          {locations || 'Loading...'}
        </h1>

        {user ? (
          <div className="relative">
            <button
              className="md:mr-8 text-sm md:text-xl font-semibold"
              onClick={handleToggleDropdown}
            >
              {user.username.charAt(0).toUpperCase() + user.username.slice(1)}
            </button>
            {isDropdownOpen && (
              <div className="absolute top-12 right-0 projects p-4  shadow-md divide-y rounded-lg w-44 mt-2">
                <Link href="/profile" className="hover:text-emerald-500">
                  Profile
                </Link>
                <button
                  className="hover:text-emerald-500"
                  onClick={handleLogout}
                >
                  Logout
                </button>
              </div>
            )}
          </div>
                ) : (
                  <>
                      <Link href="/sign-in" className="btn-md btn-outline md:mr-4">SignIn</Link>
                  </>
                )}
        <button
          className="nav-open-btn"
          aria-label="open menu"
          data-nav-toggler
          onClick={toggleNavbar}
        >
          <IonIcon icon={menuOutline} aria-hidden="true" role="img"></IonIcon>
        </button>

        <div
          className={`overlay ${isNavbarActive ? "active" : ""}`}
          data-nav-toggler
          data-overlay
          onClick={toggleNavbar}
        ></div>
      </div>
    </header>
  );
};

const NavItem = ({ label }: NavItemProps) => {
  return (
    <li className="navbar-link">
      <Link href={label === "Home" ? "/" : `/${label.toLowerCase()}`}>
        {label}
      </Link>
    </li>
  );
};

export default Header;
