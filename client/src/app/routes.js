// These paths preserve the legacy MVC URLs so existing bookmarks can continue to work.
export const publicPages = [
  ['Index', '/Home/Index'], ['About', '/Home/About'], ['Activities', '/Home/Activities'],
  ['Boutique Suites', '/Home/BoutiqueSuites'], ['Contact', '/Home/Contact'], ['Contact Us', '/Home/ContactUs'],
  ['Experiences', '/Home/Experiences'], ['Meetings', '/Home/Meetings'], ['News', '/Home/News'],
  ['Offers', '/Home/Offers'], ['Our Story', '/Home/OurStory'], ['Private Dining', '/Home/PrivateDining'],
  ['Restaurant Dining', '/Home/RestaurantDining'], ['Search', '/Home/Search'],
  ['Social Events', '/Home/SocialEvents'], ['Weddings', '/Home/Weddings'],
].map(([name, path]) => ({ name, path }));

export const accountPages = [
  ['Login', '/Account/Login'], ['Register', '/Account/Register'], ['Forgot Password', '/Account/ForgotPassword'],
  ['Reset Password', '/Account/ResetPassword'], ['Verify Code', '/Account/VerifyCode'],
  ['Send Code', '/Account/SendCode'], ['Confirm Email', '/Account/ConfirmEmail'],
  ['External Login Confirmation', '/Account/ExternalLoginConfirmation'],
  ['External Login Failed', '/Account/ExternalLoginFailure'], ['Account Locked', '/Account/Lockout'],
].map(([name, path]) => ({ name, path }));
