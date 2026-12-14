import type { QueryKey, UseMutationOptions, UseMutationResult, UseQueryOptions, UseQueryResult } from '@tanstack/react-query';
import type { AdminAuthInput, AuthResult, CurrentRotation, ErrorResponse, GetRotationScheduleParams, HealthStatus, HistoryEntry, RotationSettings, RotationSettingsInput, RotationSlot } from './api.schemas';
import { customFetch } from '../custom-fetch';
import type { ErrorType, BodyType } from '../custom-fetch';
type AwaitedInput<T> = PromiseLike<T> | T;
type Awaited<O> = O extends AwaitedInput<infer T> ? T : never;
type SecondParameter<T extends (...args: never) => unknown> = Parameters<T>[1];
export declare const getHealthCheckUrl: () => string;
/**
 * Returns server health status
 * @summary Health check
 */
export declare const healthCheck: (options?: RequestInit) => Promise<HealthStatus>;
export declare const getHealthCheckQueryKey: () => readonly ["/api/healthz"];
export declare const getHealthCheckQueryOptions: <TData = Awaited<ReturnType<typeof healthCheck>>, TError = ErrorType<unknown>>(options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof healthCheck>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof healthCheck>>, TError, TData> & {
    queryKey: QueryKey;
};
export type HealthCheckQueryResult = NonNullable<Awaited<ReturnType<typeof healthCheck>>>;
export type HealthCheckQueryError = ErrorType<unknown>;
/**
 * @summary Health check
 */
export declare function useHealthCheck<TData = Awaited<ReturnType<typeof healthCheck>>, TError = ErrorType<unknown>>(options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof healthCheck>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}): UseQueryResult<TData, TError> & {
    queryKey: QueryKey;
};
export declare const getGetCurrentRotationUrl: () => string;
/**
 * Returns who currently has ناسکە, days remaining, next person, start/end dates
 * @summary Get current rotation state
 */
export declare const getCurrentRotation: (options?: RequestInit) => Promise<CurrentRotation>;
export declare const getGetCurrentRotationQueryKey: () => readonly ["/api/rotation/current"];
export declare const getGetCurrentRotationQueryOptions: <TData = Awaited<ReturnType<typeof getCurrentRotation>>, TError = ErrorType<unknown>>(options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getCurrentRotation>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getCurrentRotation>>, TError, TData> & {
    queryKey: QueryKey;
};
export type GetCurrentRotationQueryResult = NonNullable<Awaited<ReturnType<typeof getCurrentRotation>>>;
export type GetCurrentRotationQueryError = ErrorType<unknown>;
/**
 * @summary Get current rotation state
 */
export declare function useGetCurrentRotation<TData = Awaited<ReturnType<typeof getCurrentRotation>>, TError = ErrorType<unknown>>(options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getCurrentRotation>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}): UseQueryResult<TData, TError> & {
    queryKey: QueryKey;
};
export declare const getGetRotationScheduleUrl: (params?: GetRotationScheduleParams) => string;
/**
 * Returns the next several turns in the rotation
 * @summary Get upcoming rotation schedule
 */
export declare const getRotationSchedule: (params?: GetRotationScheduleParams, options?: RequestInit) => Promise<RotationSlot[]>;
export declare const getGetRotationScheduleQueryKey: (params?: GetRotationScheduleParams) => readonly ["/api/rotation/schedule", ...GetRotationScheduleParams[]];
export declare const getGetRotationScheduleQueryOptions: <TData = Awaited<ReturnType<typeof getRotationSchedule>>, TError = ErrorType<unknown>>(params?: GetRotationScheduleParams, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getRotationSchedule>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getRotationSchedule>>, TError, TData> & {
    queryKey: QueryKey;
};
export type GetRotationScheduleQueryResult = NonNullable<Awaited<ReturnType<typeof getRotationSchedule>>>;
export type GetRotationScheduleQueryError = ErrorType<unknown>;
/**
 * @summary Get upcoming rotation schedule
 */
export declare function useGetRotationSchedule<TData = Awaited<ReturnType<typeof getRotationSchedule>>, TError = ErrorType<unknown>>(params?: GetRotationScheduleParams, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getRotationSchedule>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}): UseQueryResult<TData, TError> & {
    queryKey: QueryKey;
};
export declare const getGetRotationSettingsUrl: () => string;
/**
 * @summary Get rotation settings
 */
export declare const getRotationSettings: (options?: RequestInit) => Promise<RotationSettings>;
export declare const getGetRotationSettingsQueryKey: () => readonly ["/api/rotation/settings"];
export declare const getGetRotationSettingsQueryOptions: <TData = Awaited<ReturnType<typeof getRotationSettings>>, TError = ErrorType<unknown>>(options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getRotationSettings>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getRotationSettings>>, TError, TData> & {
    queryKey: QueryKey;
};
export type GetRotationSettingsQueryResult = NonNullable<Awaited<ReturnType<typeof getRotationSettings>>>;
export type GetRotationSettingsQueryError = ErrorType<unknown>;
/**
 * @summary Get rotation settings
 */
export declare function useGetRotationSettings<TData = Awaited<ReturnType<typeof getRotationSettings>>, TError = ErrorType<unknown>>(options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getRotationSettings>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}): UseQueryResult<TData, TError> & {
    queryKey: QueryKey;
};
export declare const getUpdateRotationSettingsUrl: () => string;
/**
 * @summary Update rotation settings (admin only)
 */
export declare const updateRotationSettings: (rotationSettingsInput: RotationSettingsInput, options?: RequestInit) => Promise<RotationSettings>;
export declare const getUpdateRotationSettingsMutationOptions: <TError = ErrorType<ErrorResponse>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof updateRotationSettings>>, TError, {
        data: BodyType<RotationSettingsInput>;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof updateRotationSettings>>, TError, {
    data: BodyType<RotationSettingsInput>;
}, TContext>;
export type UpdateRotationSettingsMutationResult = NonNullable<Awaited<ReturnType<typeof updateRotationSettings>>>;
export type UpdateRotationSettingsMutationBody = BodyType<RotationSettingsInput>;
export type UpdateRotationSettingsMutationError = ErrorType<ErrorResponse>;
/**
* @summary Update rotation settings (admin only)
*/
export declare const useUpdateRotationSettings: <TError = ErrorType<ErrorResponse>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof updateRotationSettings>>, TError, {
        data: BodyType<RotationSettingsInput>;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationResult<Awaited<ReturnType<typeof updateRotationSettings>>, TError, {
    data: BodyType<RotationSettingsInput>;
}, TContext>;
export declare const getGetRotationHistoryUrl: () => string;
/**
 * @summary Get rotation history
 */
export declare const getRotationHistory: (options?: RequestInit) => Promise<HistoryEntry[]>;
export declare const getGetRotationHistoryQueryKey: () => readonly ["/api/rotation/history"];
export declare const getGetRotationHistoryQueryOptions: <TData = Awaited<ReturnType<typeof getRotationHistory>>, TError = ErrorType<unknown>>(options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getRotationHistory>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getRotationHistory>>, TError, TData> & {
    queryKey: QueryKey;
};
export type GetRotationHistoryQueryResult = NonNullable<Awaited<ReturnType<typeof getRotationHistory>>>;
export type GetRotationHistoryQueryError = ErrorType<unknown>;
/**
 * @summary Get rotation history
 */
export declare function useGetRotationHistory<TData = Awaited<ReturnType<typeof getRotationHistory>>, TError = ErrorType<unknown>>(options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getRotationHistory>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}): UseQueryResult<TData, TError> & {
    queryKey: QueryKey;
};
export declare const getVerifyAdminUrl: () => string;
/**
 * @summary Verify admin password
 */
export declare const verifyAdmin: (adminAuthInput: AdminAuthInput, options?: RequestInit) => Promise<AuthResult>;
export declare const getVerifyAdminMutationOptions: <TError = ErrorType<ErrorResponse>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof verifyAdmin>>, TError, {
        data: BodyType<AdminAuthInput>;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof verifyAdmin>>, TError, {
    data: BodyType<AdminAuthInput>;
}, TContext>;
export type VerifyAdminMutationResult = NonNullable<Awaited<ReturnType<typeof verifyAdmin>>>;
export type VerifyAdminMutationBody = BodyType<AdminAuthInput>;
export type VerifyAdminMutationError = ErrorType<ErrorResponse>;
/**
* @summary Verify admin password
*/
export declare const useVerifyAdmin: <TError = ErrorType<ErrorResponse>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof verifyAdmin>>, TError, {
        data: BodyType<AdminAuthInput>;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationResult<Awaited<ReturnType<typeof verifyAdmin>>, TError, {
    data: BodyType<AdminAuthInput>;
}, TContext>;
export {};
//# sourceMappingURL=api.d.ts.map