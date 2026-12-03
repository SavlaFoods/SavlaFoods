import axios from 'axios';
import { API_ENDPOINTS, DEFAULT_HEADERS } from '../config/api.config';
import { setSecureItem, removeSecureItem } from '../utils/secureStorage';

export type UserType = 'customer' | 'internal';

export type InternalSession = {
  token: string;
  userId: number;
  loginName: string;
  displayName: string;
  userTypeId: number;
  roleFnId: number;
  roleOpId: number;
  email: string | null;
  mobileNo: string | null;
  canAdd: boolean;
  canEdit: boolean;
  canDelete: boolean;
};

/**
 * API 2: internal user login  ->  POST {{ip}}/getUser
 * body: { login_name, user_password }
 */
export async function requestInternalLogin(
  loginName: string,
  password: string,
): Promise<InternalSession> {
  const response = await axios({
    method: 'post',
    url: API_ENDPOINTS.LOGIN,
    data: { login_name: loginName, user_password: password },
    headers: DEFAULT_HEADERS,
  });

  const out = response.data?.output;
  if (!out?.token || out?.UserId == null) {
    throw new Error('INVALID_INTERNAL_RESPONSE');
  }

  return {
    token: out.token,
    userId: out.UserId,
    loginName: out.LoginName,
    displayName: out.DisplayName ?? out.LoginName,
    userTypeId: out.UserTypeID,
    roleFnId: out.RoleFnID,
    roleOpId: out.RoleOpId,
    email: out.Email ?? null,
    mobileNo: out.MobileNo != null ? String(out.MobileNo) : null,
    canAdd: out.Permissions?.CanAdd === 'YES',
    canEdit: out.Permissions?.CanEdit === 'YES',
    canDelete: out.Permissions?.CanDelete === 'YES',
  };
}

// Keys that only exist for a customer login. Removed when staff logs in
// so nothing from a previous customer session leaks in.
const CUSTOMER_ONLY_KEYS = ['customerID', 'FK_CUST_GROUP_ID', 'RAR'];

// Keys that only exist for an internal login.
const INTERNAL_ONLY_KEYS = [
  'internalUserId',
  'internalLoginName',
  'internalRoleFnId',
  'internalRoleOpId',
  'internalPermissions',
  'selectedCompanyId',
  'selectedCompanyName',
  'selectedUnitId',
  'selectedUnitName',
];

export async function saveInternalSession(s: InternalSession) {
  await Promise.all(CUSTOMER_ONLY_KEYS.map(removeSecureItem));

  await Promise.all([
    // same keys the existing app already reads
    setSecureItem('userToken', s.token),
    setSecureItem('Disp_name', s.displayName),
    // new keys
    setSecureItem('userType', 'internal'),
    setSecureItem('internalUserId', String(s.userId)),
    setSecureItem('internalLoginName', s.loginName),
    setSecureItem('internalRoleFnId', String(s.roleFnId)),
    setSecureItem('internalRoleOpId', String(s.roleOpId)),
    setSecureItem(
      'internalPermissions',
      JSON.stringify({
        canAdd: s.canAdd,
        canEdit: s.canEdit,
        canDelete: s.canDelete,
      }),
    ),
  ]);

  axios.defaults.headers.common['Authorization'] = `Bearer ${s.token}`;
}

/** Call this from your existing logout too. */
export async function clearAllSession() {
  const keys = [
    'userToken',
    'userType',
    'Disp_name',
    ...CUSTOMER_ONLY_KEYS,
    ...INTERNAL_ONLY_KEYS,
  ];
  await Promise.all(keys.map(removeSecureItem));
  delete axios.defaults.headers.common['Authorization'];
}
