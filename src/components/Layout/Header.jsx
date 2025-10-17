"use client";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useEffect, useState } from "react";
import { FaBars, FaChevronRight, FaShoppingCart } from "react-icons/fa";
import { getCartApi, logoutApi, getLanguageJsonDataApi, getLanguageListApi } from "@/api/apiRoutes";
import {
  clearCart,
  selectTotalItems,
  setCartData,
} from "@/redux/reducers/cartSlice";
import { clearUserData, getUserData } from "@/redux/reducers/userDataSlice";
import {
  isLogin,
  placeholderImage,
  setLanguage,
  useRTL,
} from "@/utils/Helper";
import { MdClose } from "react-icons/md";
import { useDispatch, useSelector } from "react-redux";
import CustomImageTag from "../ReUseableComponents/CustomImageTag";
import EditProfileModal from "../auth/EditProfile";
import LoginModal from "../auth/LoginModal";
import TopHeader from "./TopHeader";
import CartDialog from "../ReUseableComponents/Dialogs/CartDialog";
import { usePathname } from "next/navigation";
import AccountDialog from "../ReUseableComponents/Dialogs/AccountDialog";
import { useRouter } from "next/router";
import { useTranslation } from "./TranslationContext";
import { selectReorderMode } from "@/redux/reducers/reorderSlice";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  IoChatboxEllipsesOutline,
  IoExitOutline,
  IoLocationOutline,
  IoCardOutline,
} from "react-icons/io5";
import { CiBookmarkCheck } from "react-icons/ci";
import { FaRegCalendarCheck } from "react-icons/fa";
import { MdNotificationsNone } from "react-icons/md";
import LogoutDialog from "../ReUseableComponents/Dialogs/LogoutDialog";
import FirebaseData from "@/utils/Firebase";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useTheme } from "next-themes";
import config from "@/utils/Langconfig";
import { setTheme } from "@/redux/reducers/themeSlice";
import { setTranslations, setLanguage as setReduxLanguage } from "@/redux/reducers/translationSlice";
import toast from "react-hot-toast";
import RegisterAsProviderModal from "../auth/RegisterAsProviderModal";
import Link from "next/link";
import CustomLink from "../ReUseableComponents/CustomLink";

const Header = () => {
  const t = useTranslation();
  const router = useRouter();
  const isRTL = useRTL();
  const pathName = usePathname();
  const dispatch = useDispatch();
  const { signOut } = FirebaseData();
  const userData = useSelector(getUserData);
  const settingsData = useSelector((state) => state?.settingsData);
  const websettings = settingsData?.settings?.web_settings;
  const isLoggedIn = isLogin();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isLoginModalOpen, setLoginModalIsOpen] = useState(false);
  const [isRegisterAsProviderModalOpen, setRegisterAsProviderModalIsOpen] = useState(false);
  const [cartVisibleDeskTop, setCartVisibleDeskTop] = useState(false);
  const [cartVisibleMobile, setCartVisibleMobile] = useState(false);
  const [accountVisible, setAccountVisible] = useState(false);
  const [openLogoutDialog, setOpenLogoutDialog] = useState(false);
  const [openProfileModal, setOpenProfileModal] = useState(false);

  const isRegisterAsProviderAllow = websettings?.register_provider_from_web_setting_status === 1;

  const [dropdownStates, setDropdownStates] = useState({
    account: false,
  });

  const toggleDropdown = (key) => {
    setDropdownStates((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const defaultLang = useSelector((state) => state.translation.defaultLanguage);

  const isCheckoutPage = pathName === "/checkout";
  const isCartPage = pathName === "/cart";
  const isBecomeProviderPage = pathName === "/become-provider";

  // Access total item count using the selector
  const totalItems = useSelector(selectTotalItems);

  const isReorder = useSelector(selectReorderMode);

  const handleOpen = () => {
    setLoginModalIsOpen(true);
    setIsDrawerOpen(false);
  };

  const handleOpenRegisterAsProviderModal = () => {
    setRegisterAsProviderModalIsOpen(true);
    setIsDrawerOpen(false);
  };

  const toggleDrawer = () => {
    setIsDrawerOpen(!isDrawerOpen);
  };

  const fcmId = userData?.web_fcm_id;

  const handleLogout = async (e) => {
    e.preventDefault();
    const response = await logoutApi({ fcm_id: fcmId });
    if (response?.error === false) {
      setOpenLogoutDialog(false);
      dispatch(clearUserData());
      dispatch(clearCart());
      signOut();
      router.push("/");
      toast.success(response?.message);
    } else {
      toast.error(t("somethingWentWrong"));
    }
  };

  const handleOpenLogoutDialog = (e) => {
    e.preventDefault();
    setOpenLogoutDialog(true);
  };

  // Fetch cart data from API
  const fetchCartDetails = async () => {
    try {
      // Skip cart fetch if we're in a reorder process
      if (isReorder) {
        return;
      }

      const response = await getCartApi();
      if (response?.error === false) {
        const cartData = response.data?.cart_data;

        const structuredCartItems = cartData?.data.map((item) => ({
          ...item,
          ...item.servic_details,
        }));

        dispatch(
          setCartData({
            provider: cartData,
            items: structuredCartItems || [],
          })
        );
      } else {

        dispatch(clearCart());
      }
    } catch (error) {
      console.error("Error fetching cart:", error);

    }
  };

  useEffect(() => {
    if (isLoggedIn && !isReorder && !isCheckoutPage) {
      fetchCartDetails();
    }
  }, [isLoggedIn, isReorder, isCheckoutPage]);

  const [isOpenHam, setIsOpenHam] = useState(false);


  // topHeader functions and states 

  const [showMobileNav, setShowMobileNav] = useState(false)

  const [isOpen, setIsOpen] = useState(false);
  const [isMobileLangOpen, setIsMobileLangOpen] = useState(false);
  const { theme, setTheme: setNextTheme } = useTheme();
  const currentLanguage = useSelector((state) => state.translation.currentLanguage);
  const selectedLanguage = useSelector((state) => state.translation.selectedLanguage?.langCode || currentLanguage?.langCode);

  // State for API languages
  const [languages, setLanguages] = useState([]);
  const [isLoadingLangs, setIsLoadingLangs] = useState(true);
  const [langError, setLangError] = useState(null);

  // Get available languages from API
  const fetchLanguages = async () => {
    try {
      setIsLoadingLangs(true);
      setLangError(null);

      const response = await getLanguageListApi();

      if (!response?.data) {
        throw new Error('Invalid response from language list API');
      }

      // Transform API data to match our format
      const apiLanguages = response.data.map(lang => ({
        id: lang.id,
        langCode: lang.code,
        language: lang.language,
        image: lang.image,
        isRtl: lang.is_rtl === "1"
      }));

      setLanguages(apiLanguages);
    } catch (error) {
      console.error("Failed to fetch languages:", error);
      setLangError(error.message);
      // Fallback to config languages
      setLanguages(config.supportedLanguages);
    } finally {
      setIsLoadingLangs(false);
    }
  };

  useEffect(() => {
    fetchLanguages();
  }, [dispatch]);

  useEffect(() => {
    document.documentElement.dir = currentLanguage.isRtl ? "rtl" : "ltr";
  }, [currentLanguage.isRtl]);

  const toggleTheme = () => {
    const newTheme = theme === "dark" ? "light" : "dark";
    setNextTheme(newTheme);
    dispatch(setTheme(newTheme));
  };

  // Function to update URL with language parameter using Next.js router
  const updateUrlWithLanguage = (langCode) => {
    try {
      // Get current query parameters
      const currentQuery = { ...router.query };
      
      // Add or update the lang parameter
      currentQuery.lang = langCode;
      
      // Update the URL without causing a page reload
      router.replace(
        {
          pathname: router.pathname,
          query: currentQuery
        },
        undefined,
        { shallow: true } // Use shallow routing to avoid page reload
      );
      
    } catch (error) {
      console.error('Error updating URL with language parameter:', error);
    }
  };

  const handleLanguageChange = async (value) => {
    try {
      setIsOpen(false);
      setIsMobileLangOpen(false);
      
      const langObject = languages.find(
        (lang) => lang.langCode.toLowerCase() === value.toLowerCase()
      );

      if (!langObject) {
        throw new Error('Language not found');
      }

      // First load translations
      const response = await getLanguageJsonDataApi({
        language_code: langObject.langCode,
        platform: "web"
      });

      if (response?.data) {
        // Update Redux state synchronously
        dispatch(setReduxLanguage(langObject));
        dispatch(setTranslations(response.data));
        
        // Update document direction
        document.documentElement.dir = langObject.isRtl ? "rtl" : "ltr";

        // Update URL
        const currentQuery = { ...router.query };
        currentQuery.lang = langObject.langCode;
        router.replace(
          {
            pathname: router.pathname,
            query: currentQuery
          },
          undefined,
          { shallow: true }
        );
      } else {
        throw new Error('No translation data received');
      }
    } catch (error) {
      console.error('Error changing language:', error);
      toast.error(t("errorLoadingTranslations"));
    }
  };

  const getCurrentLanguageDisplay = () => {
    if (isLoadingLangs) return t("loading");
    if (langError) return t("error");

    const lang = languages.find(
      (lang) => lang.langCode === selectedLanguage
    );
    return lang?.language || t("selectLanguage");
  };

  const handleMobileNav = () => {
    setIsOpenHam(!isOpenHam)
    setShowMobileNav(!showMobileNav)
  }


  return (
    <header className="w-full sticky top-0 z-50 card_bg dark:bg-gray-900 !border-b !border-[#21212114] shadow-[0px_15px_47px_0px_rgba(0,0,0,0.04)]">
      <div>
        {/* Top header */}
        <TopHeader />

        {/* Main header */}
        <div className={`safari-header w-full card_bg py-4 px-4 flex justify-between items-center flex-wrap md:flex-nowrap ${showMobileNav ? 'h-70' : 'h-16'} md:h-max transition-all duration-500 overflow-hidden`}>
          <div className="container mx-auto flex justify-between items-center">
            <CustomLink href="/" title={t("home")} className="relative">
              <CustomImageTag
                src={websettings?.web_logo}
                alt="logo"
                className="h-[40px] md:h-[60px] w-[160px] md:w-full max-w-[220px] safari-logo"
              />
            </CustomLink>

            {/* Desktop Navigation */}
            <nav className="hidden lg:flex gap-6 text_color">
              <CustomLink
                href="/"
                className={`relative group text-base font-normal hover:primary_text_color transition-colors ${pathName === "/" ? "primary_text_color" : ""
                  }`}
                title={t("home")}
              >
                {t("home")}
                <span
                  className={`absolute left-1/2 -bottom-1  h-0.5 primary_bg_color transition-all duration-300 ease-in-out transform -translate-x-1/2 ${pathName === "/" ? "w-3/4" : "w-0 group-hover:w-3/4"
                    }`}
                ></span>
              </CustomLink>

              <CustomLink
                href="/services"
                className={`relative group text-base font-normal hover:primary_text_color transition-colors ${pathName === "/services" ? "primary_text_color" : ""
                  }`}
                title={t("services")}
              >
                {t("services")}
                <span
                  className={`absolute left-1/2 -bottom-1  h-0.5 primary_bg_color transition-all duration-300 ease-in-out transform -translate-x-1/2 ${pathName === "/services"
                    ? "w-3/4"
                    : "w-0 group-hover:w-3/4"
                    }`}
                ></span>
              </CustomLink>

              <CustomLink
                href="/providers"
                className={`relative group text-base font-normal hover:primary_text_color transition-colors ${pathName === "/providers" ? "primary_text_color" : ""
                  }`}
                title={t("providers")}
              >
                {t("providers")}
                <span
                  className={`absolute left-1/2 -bottom-1  h-0.5 primary_bg_color transition-all duration-300 ease-in-out transform -translate-x-1/2 ${pathName === "/providers"
                    ? "w-3/4"
                    : "w-0 group-hover:w-3/4"
                    }`}
                ></span>
              </CustomLink>

              <CustomLink
                href="/about-us"
                className={`relative group text-base font-normal hover:primary_text_color transition-colors ${pathName === "/about-us" ? "primary_text_color" : ""
                  }`}
                title={t("aboutUs")}
              >
                {t("aboutUs")}
                <span
                  className={`absolute left-1/2 -bottom-1  h-0.5 primary_bg_color transition-all duration-300 ease-in-out transform -translate-x-1/2 ${pathName === "/about-us" ? "w-3/4" : "w-0 group-hover:w-3/4"
                    }`}
                ></span>
              </CustomLink>

              <CustomLink
                href="/contact-us"
                className={`relative group text-base font-normal hover:primary_text_color transition-colors ${pathName === "/contact-us" ? "primary_text_color" : ""
                  }`}
                title={t("contactUs")}
              >
                {t("contactUs")}
                <span
                  className={`absolute left-1/2 -bottom-1  h-0.5 primary_bg_color transition-all duration-300 ease-in-out transform -translate-x-1/2 ${pathName === "/contact-us"
                    ? "w-3/4"
                    : "w-0 group-hover:w-3/4"
                    }`}
                ></span>
              </CustomLink>
            </nav>

            {isLoggedIn ? (
              <div
                className={`hidden lg:flex items-center space-x-4 ${isRTL ? "space-x-reverse" : ""
                  }`}
              >

                {isBecomeProviderPage && isRegisterAsProviderAllow && 
                  <button
                    onClick={handleOpenRegisterAsProviderModal}
                    className="bg-[#29363F] px-4 py-2 text-white rounded-lg flex items-center gap-2 hover:primary_bg_color transition-all duration-300">
                    {t("registerAsProvider")}
                  </button>
                }
                {/* Cart Dialog - Single Instance */}
                {!isCheckoutPage && !isCartPage && (
                  <div className="relative">
                    <CartDialog
                      totalItems={totalItems}
                      isVisible={cartVisibleDeskTop}
                      onOpenChange={setCartVisibleDeskTop}
                    />
                  </div>
                )}
                <div className="relative">
                  <AccountDialog
                    userData={userData}
                    handleLogout={handleOpenLogoutDialog}
                    isVisible={accountVisible}
                    onOpenChange={setAccountVisible}
                  />
                </div>
              </div>
            ) : (
              <div className="hidden lg:flex items-center space-x-4">
                {isBecomeProviderPage && isRegisterAsProviderAllow? (
                  <button
                    onClick={handleOpenRegisterAsProviderModal}
                    className="bg-[#29363F] px-4 py-2 text-white rounded-lg flex items-center gap-2 hover:primary_bg_color transition-all duration-300">
                    {t("registerAsProvider")}
                  </button>
                ) : (
                  <button
                    className="primary_bg_color px-4 py-2 text-white rounded-lg"
                    onClick={handleOpen}
                  >
                    {t("login")}
                  </button>
                )}

              </div>
            )}

            {/* Hamburger / Close Icon */}
            <div className="flex items-center gap-4 md:hidden">
              {isLoggedIn && !isCheckoutPage && !isCartPage && (
                <CustomLink href={'/cart'}>

                  <div
                    className="relative text-white primary_bg_color h-[36px] w-[36px] rounded-[8px] p-2 flex items-center justify-center cursor-pointer"
                  >
                    <FaShoppingCart
                      size={18}
                      className={`${isRTL ? "transform scale-x-[-1]" : ""}`}
                    />
                    {totalItems > 0 && (
                      <span className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs">
                        {totalItems}
                      </span>
                    )}

                  </div>
                </CustomLink>
              )}

              <button
                className="relative w-6 h-5 flex flex-col justify-between md:hidden"
                onClick={() => handleMobileNav()}
              >
                <span
                  className={`block h-[2px] w-6 bg-black dark:bg-white rounded transition-transform duration-300 ${isOpenHam ? "rotate-45 translate-y-[8px]" : ""
                    }`}
                ></span>
                <span
                  className={`block h-[2px] w-6 bg-black dark:bg-white rounded transition-opacity duration-300 ${isOpenHam ? "opacity-0" : "opacity-100"
                    }`}
                ></span>
                <span
                  className={`block h-[2px] w-6 bg-black dark:bg-white rounded transition-transform duration-300 ${isOpenHam ? "-rotate-45 -translate-y-2.5" : ""
                    }`}
                ></span>
              </button>
            </div>

            {/* Mobile Navigation Toggle */}

            <div className="hidden lg:hidden md:flex items-center space-x-4">
              {isLoggedIn && !isCheckoutPage && !isCartPage && (
                <div className={`relative ${isRTL ? "ml-2" : ""}`}>
                  <CartDialog
                    totalItems={totalItems}
                    isVisible={cartVisibleMobile}
                    onOpenChange={setCartVisibleMobile}
                  />
                </div>
              )}
              <Sheet
                open={isDrawerOpen}
                onOpenChange={setIsDrawerOpen}
                direction="right"
              >
                <SheetTrigger asChild>
                  <button
                    className="description_color dark:text-white"
                    onClick={toggleDrawer}
                  >
                    <FaBars size={24} />
                  </button>
                </SheetTrigger>
                {/* Drawer Content - Opens from Right */}
                <SheetContent className="w-[85%] sm:w-[350px] p-0">
                  <div className="flex flex-col h-full">
                    {/* Logo and Close Button */}
                    <div className="flex items-center justify-between p-4 border-b">
                      <div className="w-auto h-24">
                        <CustomImageTag
                          src={websettings?.web_logo}
                          alt="Logo"
                          className="w-full h-full object-contain"
                        />
                      </div>
                      <SheetClose asChild>
                        <button className="description_color hover:text-gray-700">
                          <MdClose size={24} />
                        </button>
                      </SheetClose>
                    </div>

                    {/* Navigation Links */}
                    <div className="flex-1 overflow-y-auto">
                      <div className="flex flex-col">
                        <CustomLink
                          href="/"
                          className={`p-4 border-b description_color dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 flex items-center justify-between ${pathName === "/"
                            ? "light_bg_color !primary_text_color"
                            : ""
                            }`}
                          title={t("home")}
                        >
                          <span>{t("home")}</span>
                          <span className="text-gray-400">›</span>
                        </CustomLink>

                        <CustomLink
                          href="/services"
                          className={`p-4 border-b description_color dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 flex items-center justify-between ${pathName === "/services"
                            ? "light_bg_color !primary_text_color"
                            : ""
                            }`}
                          title={t("services")}
                        >
                          <span>{t("services")}</span>
                          <span className="text-gray-400">›</span>
                        </CustomLink>

                        <CustomLink
                          href="/providers"
                          className={`p-4 border-b description_color dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 flex items-center justify-between ${pathName === "/providers"
                            ? "light_bg_color !primary_text_color"
                            : ""
                            }`}
                          title={t("providers")}
                        >
                          <span>{t("providers")}</span>
                          <span className="text-gray-400">›</span>
                        </CustomLink>

                        <CustomLink
                          href="/about-us"
                          className={`p-4 border-b description_color dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 flex items-center justify-between ${pathName === "/about-us"
                            ? "light_bg_color !primary_text_color"
                            : ""
                            }`}
                          title={t("aboutUs")}
                        >
                          <span>{t("aboutUs")}</span>
                          <span className="text-gray-400">›</span>
                        </CustomLink>
                        {websettings?.show_become_provider_page && (
                          <CustomLink
                            href="/become-provider"
                            className={`p-4 border-b description_color dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 flex items-center justify-between ${pathName === "/become-provider"
                              ? "light_bg_color !primary_text_color"
                              : ""
                              }`}
                            title={t("becomeProvider")}
                          >
                            <span>{t("becomeProvider")}</span>
                            <span className="text-gray-400">›</span>
                          </CustomLink>
                        )}

                        <CustomLink
                          href="/contact-us"
                          className={`p-4 border-b description_color dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 flex items-center justify-between ${pathName === "/contact-us"
                            ? "light_bg_color !primary_text_color"
                            : ""
                            }`}
                          title={t("contactUs")}
                        >
                          <span>{t("contactUs")}</span>
                          <span className="text-gray-400">›</span>
                        </CustomLink>

                        {/* Account Section */}
                        <div className="flex flex-col justify-between h-full">
                          {isLoggedIn ? (
                            <div className="border-b">
                              <button
                                onClick={() => toggleDropdown("account")}
                                className="w-full p-4 description_color dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 flex items-center justify-between"
                              >
                                <div className="flex items-center space-x-3">
                                  <Avatar className="w-[40px] h-[40px]">
                                    <AvatarImage
                                      src={
                                        userData?.image
                                          ? userData?.image
                                          : placeholderImage
                                      }
                                      alt={userData?.username}
                                    />
                                    <AvatarFallback>
                                      {userData?.username
                                        ?.split(" ")
                                        .map((word) => word[0]?.toUpperCase())
                                        .slice(0, 2)
                                        .join("") || "NA"}
                                    </AvatarFallback>
                                  </Avatar>
                                  <div>
                                    <div className="text-base font-semibold line-clamp-1 text-left">
                                      {userData?.username}
                                    </div>
                                    <div className="text-sm font-normal description_color text-left">
                                      {userData?.email}
                                    </div>
                                  </div>
                                </div>
                                <span
                                  className={`transform transition-transform ${dropdownStates.account ? "rotate-90" : ""
                                    }`}
                                >
                                  ›
                                </span>
                              </button>
                              {dropdownStates.account && (
                                <div className="bg-gray-50 dark:bg-gray-800">
                                  <CustomLink
                                    href="/general-bookings"
                                    className={`flex items-center gap-4 p-4 pl-8 description_color dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 ${pathName === "/general-bookings"
                                      ? "light_bg_color !primary_text_color"
                                      : ""
                                      }`}
                                  >
                                    <span
                                      className={
                                        pathName === "/general-bookings"
                                          ? "primary_text_color"
                                          : ""
                                      }
                                    >
                                      <FaRegCalendarCheck size={24} />
                                    </span>
                                    <span className="text-base">
                                      {t("bookings")}
                                    </span>
                                  </CustomLink>

                                  <button
                                    onClick={() => router.push("/chats")}
                                    className={`w-full flex items-center gap-4 p-4 pl-8 description_color dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 ${pathName === "/chats"
                                      ? "light_bg_color !primary_text_color"
                                      : ""
                                      }`}
                                  >
                                    <span
                                      className={
                                        pathName === "/chats"
                                          ? "primary_text_color"
                                          : ""
                                      }
                                    >
                                      <IoChatboxEllipsesOutline size={24} />
                                    </span>
                                    <span className="text-base">
                                      {t("chats")}
                                    </span>
                                  </button>

                                  <CustomLink
                                    href="/notifications"
                                    className={`flex items-center gap-4 p-4 pl-8 description_color dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 ${pathName === "/notifications"
                                      ? "light_bg_color !primary_text_color"
                                      : ""
                                      }`}
                                  >
                                    <span
                                      className={
                                        pathName === "/notifications"
                                          ? "primary_text_color"
                                          : ""
                                      }
                                    >
                                      <MdNotificationsNone size={24} />
                                    </span>
                                    <span className="text-base">
                                      {t("notifications")}
                                    </span>
                                  </CustomLink>

                                  <CustomLink
                                    href="/bookmarks"
                                    className={`flex items-center gap-4 p-4 pl-8 description_color dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 ${pathName === "/bookmarks"
                                      ? "light_bg_color !primary_text_color"
                                      : ""
                                      }`}
                                  >
                                    <span
                                      className={
                                        pathName === "/bookmarks"
                                          ? "primary_text_color"
                                          : ""
                                      }
                                    >
                                      <CiBookmarkCheck size={24} />
                                    </span>
                                    <span className="text-base">
                                      {t("bookmarks")}
                                    </span>
                                  </CustomLink>

                                  <CustomLink
                                    href="/addresses"
                                    className={`flex items-center gap-4 p-4 pl-8 description_color dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 ${pathName === "/addresses"
                                      ? "light_bg_color !primary_text_color"
                                      : ""
                                      }`}
                                  >
                                    <span
                                      className={
                                        pathName === "/addresses"
                                          ? "primary_text_color"
                                          : ""
                                      }
                                    >
                                      <IoLocationOutline size={24} />
                                    </span>
                                    <span className="text-base">
                                      {t("addresses")}
                                    </span>
                                  </CustomLink>

                                  <CustomLink
                                    href="/payment-history"
                                    className={`flex items-center gap-4 p-4 pl-8 description_color dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 ${pathName === "/payment-history"
                                      ? "light_bg_color !primary_text_color"
                                      : ""
                                      }`}
                                  >
                                    <span
                                      className={
                                        pathName === "/payment-history"
                                          ? "primary_text_color"
                                          : ""
                                      }
                                    >
                                      <IoCardOutline size={24} />
                                    </span>
                                    <span className="text-base">
                                      {t("paymentHistory")}
                                    </span>
                                  </CustomLink>

                                  <button
                                    onClick={handleOpenLogoutDialog}
                                    className="w-full flex items-center gap-4 p-4 pl-8 description_color dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
                                  >
                                    <span className="primary_text_color">
                                      <IoExitOutline size={24} />
                                    </span>
                                    <span className="text-base">
                                      {t("logout")}
                                    </span>
                                  </button>
                                </div>
                              )}
                            </div>
                          ) : (
                            <div className="p-4 border-b">
                              {isBecomeProviderPage && isRegisterAsProviderAllow ? (
                                <button
                                  className="w-full text-center bg-[#29363F] px-4 py-2 text-white rounded-lg flex items-center justify-center gap-2 hover:primary_bg_color transition-all duration-300"
                                  onClick={handleOpenRegisterAsProviderModal}
                                >
                                  {t("registerAsProvider")}
                                </button>
                              ) : (
                                <button
                                  className="w-full primary_bg_color px-4 py-2 text-white rounded-lg"
                                  onClick={handleOpen}
                                >
                                  {t("login")}
                                </button>
                              )}

                            </div>
                          )}

                          {/* Settings Section - Dark Mode & Language */}
                          <div className="border-t mt-auto">
                            {/* Dark Mode Toggle */}
                            <div className="flex items-center justify-between p-4 border-b">
                              <span className="text-base font-medium description_color dark:text-gray-300">
                                {t("darkMode")}
                              </span>
                              <button
                                onClick={toggleTheme}
                                className="w-12 h-6 bg-gray-300 dark:bg-gray-600 rounded-full p-1 flex items-center justify-between cursor-pointer relative"
                              >
                                <div
                                  className={`w-4 h-4 bg-white rounded-full shadow-md transform transition-transform absolute ${theme === "dark"
                                    ? "translate-x-6"
                                    : "translate-x-0"
                                    }`}
                                ></div>
                              </button>
                            </div>

                            {/* Language Selector */}
                            <div className="p-4">
                              <div className="mb-2">
                                <span className="text-base font-medium description_color dark:text-gray-300">
                                  {t("language")}
                                </span>
                              </div>
                              <Select
                                open={isMobileLangOpen}
                                onOpenChange={setIsMobileLangOpen}
                                value={selectedLanguage}
                                onValueChange={handleLanguageChange}
                              >
                                <SelectTrigger className="w-full bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg">
                                  <div className="flex items-center gap-2">
                                    {!isLoadingLangs && !langError && (
                                      <CustomImageTag
                                        src={languages.find(lang => lang.langCode === selectedLanguage)?.image}
                                        alt={getCurrentLanguageDisplay()}
                                        width={0}
                                        height={0}
                                        className="w-5 h-5 rounded-sm object-cover"
                                      />
                                    )}
                                    <span>{getCurrentLanguageDisplay()}</span>
                                  </div>
                                </SelectTrigger>
                                <SelectContent className="z-[9999] min-w-[200px] bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg" onPointerDownOutside={() => setIsMobileLangOpen(false)}>
                                  {isLoadingLangs ? (
                                    <SelectItem value="loading" disabled className="flex items-center gap-2 py-3 px-4 text-gray-500">
                                      <div className="w-4 h-4 border-2 border-gray-300 border-t-blue-500 rounded-full animate-spin"></div>
                                      <span>{t("loading")}...</span>
                                    </SelectItem>
                                  ) : langError ? (
                                    <SelectItem value="error" disabled className="flex items-center gap-2 py-3 px-4 text-red-500">
                                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                                        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                                      </svg>
                                      <span>{t("errorLoadingLanguages")}</span>
                                    </SelectItem>
                                  ) : (
                                    languages.map((lang) => (
                                      <SelectItem
                                        key={lang.id}
                                        value={lang.langCode}
                                        className={`cursor-pointer py-3 px-4 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors duration-150 flex items-center gap-3 w-full ${selectedLanguage === lang.langCode
                                          ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400'
                                          : 'text-gray-700 dark:text-gray-300'
                                          }`}
                                      >
                                        {/* Language flag */}
                                        <div className="flex items-center gap-2">
                                          <CustomImageTag
                                            src={lang.image}
                                            alt={lang.language}
                                            width={0}
                                            height={0}
                                            className="w-6 h-6 rounded-sm object-cover border border-gray-200 dark:border-gray-600 mr-2"
                                          />
                                          <span>
                                            {lang.language}
                                          </span>
                                        </div>
                                      </SelectItem>
                                    ))
                                  )}
                                </SelectContent>
                              </Select>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </SheetContent>
              </Sheet>
            </div>

          </div>

          <div className="flex flex-col gap-6 w-full text-sm pt-4 md:hidden text-black dark:text-white">
            <CustomLink href={'/about-us'} title={t("aboutUs")}>
              {t("aboutUs")}
            </CustomLink>
            <CustomLink href={'/contact-us'} title={t("contactUs")}>
              {t("contactUs")}
            </CustomLink>
            {websettings?.show_become_provider_page && (
              <CustomLink href={'/become-provider'} title={t("becomeProvider")}>
                {t("becomeProvider")}
              </CustomLink>
            )}
            <div>
              <Select
                open={isOpen}
                onOpenChange={setIsOpen}
                value={selectedLanguage}
                onValueChange={handleLanguageChange}
              >
                <SelectTrigger
                  className="p-0 flex items-center justify-between bg-transparent w-full [&>svg]:hidden border-none focus:outline-none focus:!ring-0 focus-visible:ring-0 focus-visible:ring-offset-0 h-auto focus:ring-offset-0"
                  onClick={() => setIsOpen(true)}
                >
                  <div className="flex items-center gap-2">
                    {/* Show current language flag */}
                    {!isLoadingLangs && !langError && (
                      <CustomImageTag
                        src={languages.find(lang => lang.langCode === selectedLanguage)?.image}
                        alt={getCurrentLanguageDisplay()}
                        width={0}
                        height={0}
                        className="w-5 h-5 rounded-sm object-cover"
                      />
                    )}
                    <SelectValue>{getCurrentLanguageDisplay()}</SelectValue>
                  </div>
                  <FaChevronRight className="text-gray-400 !block rtl:rotate-180" />
                </SelectTrigger>
                <SelectContent
                  className="z-[9999] min-w-[200px] bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg"
                  onPointerDownOutside={() => setIsOpen(false)}
                >
                  {isLoadingLangs ? (
                    <SelectItem value="loading" disabled className="flex items-center gap-2 py-3 px-4 text-gray-500">
                      <div className="w-4 h-4 border-2 border-gray-300 border-t-blue-500 rounded-full animate-spin"></div>
                      <span>{t("loading")}...</span>
                    </SelectItem>
                  ) : langError ? (
                    <SelectItem value="error" disabled className="flex items-center gap-2 py-3 px-4 text-red-500">
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                      </svg>
                      <span>{t("errorLoadingLanguages")}</span>
                    </SelectItem>
                  ) : (
                    languages.map((lang) => (
                      <SelectItem
                        key={lang.id}
                        value={lang.langCode}
                        className={`cursor-pointer py-3 px-4 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors duration-150 flex items-center gap-3 w-full`}
                      >
                        {/* Language flag */}
                        <div className="flex items-center gap-2">
                          <CustomImageTag
                            src={lang.image}
                            alt={lang.language}
                            width={0}
                            height={0}
                            className="w-6 h-6 rounded-sm object-cover border border-gray-200 dark:border-gray-600 mr-2"
                          />
                          <span>
                            {lang.language}
                          </span>
                        </div>

                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center justify-between">
              <span>{t("darkMode")}</span>
              <div className="flex items-center space-x-2 rtl:space-x-reverse ">

                <button
                  onClick={toggleTheme}
                  className="w-9 h-4 bg-[#00000036] dark:bg-white rounded-full p-1 flex items-center justify-between cursor-pointer relative"
                >
                  <div
                    className={`w-3 h-3 bg-white dark:primary_bg_color rounded-full shadow-md transform transition-transform absolute ${theme === "dark"
                      ? "rtl:-translate-x-6 ltr:translate-x-4"
                      : "translate-x-0"
                      }`}
                  ></div>
                </button>
              </div>
            </div>

          </div>


        </div>
      </div>
      {isLoginModalOpen && (
        <LoginModal
          open={isLoginModalOpen}
          close={() => setLoginModalIsOpen(false)}
          setOpenProfileModal={setOpenProfileModal}
        />
      )}
      {openProfileModal && (
        <EditProfileModal
          open={openProfileModal}
          close={() => setOpenProfileModal(false)}
          isEditProfile={false}

        />
      )}

      {openLogoutDialog && (
        <LogoutDialog
          isOpen={openLogoutDialog}
          onClose={() => setOpenLogoutDialog(false)}
          onLogout={handleLogout}
        />
      )}
      {isRegisterAsProviderModalOpen && (
        <>
          <RegisterAsProviderModal
            isOpen={isRegisterAsProviderModalOpen}
            onClose={() => {
              setRegisterAsProviderModalIsOpen(false);
            }}
          />
        </>
      )}
    </header>
  );
};

export default Header;


