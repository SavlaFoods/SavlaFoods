// src/config/api.config

import { getSecureItem } from '../utils/secureStorage';
import { getSecureOrAsyncItem } from '../utils/migrationHelper';

const YOUR_COMPUTER_IP = '202.189.234.140';
// const YOUR_COMPUTER_IP = '192.168.1.37';
const PORT = '5000';

export const API_BASE_URL = `http://${YOUR_COMPUTER_IP}:${PORT}/sf/v1`;
// export const BASE_URL = `http://${YOUR_COMPUTER_IP}:${PORT}`;

export const API_ENDPOINTS = {
  // LOGIN: `${API_BASE_URL}/getUserAccountID`,
  LOGIN: `${API_BASE_URL}/mainLogin/login`,
  GET_CUSTOMER_ID: `${API_BASE_URL}/getCustomerID`,
  GET_LIST_ACCOUNT: `${API_BASE_URL}/listAccounts`,
  GET_CUSTOMER_INFO: `${API_BASE_URL}/getCustomerInfo`,
  ITEM_CATEGORIES: `${API_BASE_URL}/getItemCatSubCat`,
  GET_ITEMS: `${API_BASE_URL}/getItemsBySubCategory`,
  GET_ITEM_DETAILS: `${API_BASE_URL}/getItemDetailswithStock`,

  //Searching
  SEARCH_STOCK_ITEMS: `${API_BASE_URL}/searchStockItems`,
  SEARCH_ITEMS: `${API_BASE_URL}/search/SearchItems`,

  //Switch Account
  GET_ACCOUNTS_BY_GROUP: `${API_BASE_URL}/getAccountsByGroup`,
  SWITCH_ACCOUNT: `${API_BASE_URL}/switchAccount`,

  //OrderHistory&Pending Flow
  GET_PLACEORDER_DETAILS: `${API_BASE_URL}/order/placeOrder`,
  GET_PENDING_ORDERS_WITH_STATUS: `${API_BASE_URL}/order/getPendingOrderswithstatus`,
  GET_ORDER_HISTORY: `${API_BASE_URL}/order/getOrderHistory`,
  GET_PENDING_ORDERS: `${API_BASE_URL}/order/getPendingOrders`,
  UPDATE_PENDING_ORDER: `${API_BASE_URL}/order/updatePendingOrder`,
  GET_CANCEL_ORDER: `${API_BASE_URL}/order/cancelOrder`,
  DELETE_ORDER: `${API_BASE_URL}/order/deleteOrder`,
  GET_APPROVED_ORDERS: `${API_BASE_URL}/order/getPendingOrderswithstatus`,

  //labor
  GET_LABOUR_CHARGES: `${API_BASE_URL}/labourCharges/getlabourcharges`,

  //Inward/OutwardReport
  GET_INWARD_REPORT: `${API_BASE_URL}/reports/getInwardData`,
  GET_OUTWARD_REPORT: `${API_BASE_URL}/reports/getOutwardData`,

  //Summary
  GET_ALL_SUMMARY: `${API_BASE_URL}/reports/getTotalInwardOutward`,
  GET_ITEMWISE_SUMMARY: `${API_BASE_URL}/reports/getItemWiseTotals`,

  //StockReport
  GET_STOCK_REPORT: `${API_BASE_URL}/stocks/getStockReport`,
  GET_STOCK_ITEMWISE: `${API_BASE_URL}/stocks/getItemWiseSummary`,
  GET_STOCK_CATEGORYWISE: `${API_BASE_URL}/stocks/getCategoryWiseSummary`,
  GET_STOCK_CATEGORY_SUB_AVAILABILITY: `${API_BASE_URL}/stocks/StockCategorySubAvailability`,

  //LotReport
  GET_LOT_REPORT: `${API_BASE_URL}/lots/getLotReport`,

  //GRNdetails
  GET_GRN_DETAILS: `${API_BASE_URL}/reports/GRNdetails`,

  //DCdetails
  GET_DC_DETAILS: `${API_BASE_URL}/lots/deliveryChallanDetails`,

  //ZeroStockReport
  GET_ZERO_STOCK_REPORT: `${API_BASE_URL}/zerostock/getZeroStock`,
  GET_FINANCIAL_YEARS: `${API_BASE_URL}/zerostock/getFinancialYears`,

  //PDF
  GET_STOCK_PDF_REPORT: `${API_BASE_URL}/stocks/getStockpdf`,
  GET_ZERO_STOCK_PDF_REPORT: `${API_BASE_URL}/stocks/getZeroStockpdf`,
  GET_INVOICESUMMARY_PDF_REPORT: `${API_BASE_URL}/invoice/getInvoicepdf`,

  //Invoice

  GET_INVOICE_REPORT: `${API_BASE_URL}/invoice/getInvoiceReportTable`,
  GET_TAX_INVOICE_DETAILS: `${API_BASE_URL}/invoice/taxinvoice`,
  GET_PDF_REPORT: `${API_BASE_URL}/invoice/taxinvoice/pdf`,
  GET_OUTSTANDING_REPORT: `${API_BASE_URL}/hsnlocal/outstandingReport`,

  GET_ALL_CATEGORIES_SUBCATEGORIES: `${API_BASE_URL}/search/CategorySubAvailability`,
  GET_ALL_CATEGORIES_SUBCATEGORIES_OUTWARD: `${API_BASE_URL}/search/OutwardCategorySubAvailability`,

  GET_GRN_DETAILS_PDF: `${API_BASE_URL}/reports/GRNdetailsPDF`,
  GET_DC_DETAILS_PDF: `${API_BASE_URL}/lots/deliveryChallanDetailsPDF`,

  //Stock Report
  GET_STOCK_CATEGORIES: `${API_BASE_URL}/stocks/StockCategorySubAvailability`,

  //zero stock report
  GET_ZERO_CATEGORIES: `${API_BASE_URL}/zerostock/ZeroStockCatSubAvailability`,

  //Alerts
  EXPIRY_ALERTS: (customerID: string | number) =>
    `${API_BASE_URL}/expiry-alerts/${customerID}`,

  //Internal API
  // INTERNAL_LOGIN: `${API_BASE_URL}/supervisor/getUser`,
  COMPANY_DETAILS: `${API_BASE_URL}/supervisor/getCompanyDetails`,
  SEARCH_LOCATION: `${API_BASE_URL}/supervisor/search-location`,
  LOT_HISTORY: (lotNo: string | number, companyId: string | number) =>
    `${API_BASE_URL}/supervisor/location/${lotNo}?companyId=${companyId}`,
  ALL_CUSTOMERS: `${API_BASE_URL}/supervisor/allCustomers`,
  INVOICE_REPORT: `${API_BASE_URL}/supervisor/getInvoiceReportlocal`,
  ALL_LOT_REPORT: `${API_BASE_URL}/supervisor/getAllLotReport`,

  INVOICE_PDF: `${API_BASE_URL}/invoice-pdfs/pdf`,
  PRE_GRN_LIST: `${API_BASE_URL}/supervisor/preGrnList`,
};

export const BASE_IMAGE_PATH = `${API_BASE_URL}/assets/images`;

export const getImagePath = (imageFileName: string) => {
  if (!imageFileName) return null;
  return `${BASE_IMAGE_PATH}/${imageFileName}`;
};

export const DEFAULT_HEADERS = {
  'Content-Type': 'application/json',
  Accept: 'application/json',
};

// Add this new function
export const getAuthHeaders = async () => {
  // Get token from secure storage
  const token = await getSecureOrAsyncItem('userToken');

  return {
    ...DEFAULT_HEADERS,
    Authorization: token ? `Bearer ${token}` : '',
  };
};
