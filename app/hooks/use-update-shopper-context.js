/*
 * Copyright (c) 2024, salesforce.com, inc.
 * All rights reserved.
 * SPDX-License-Identifier: BSD-3-Clause
 * For full license text, see the LICENSE file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */

import isEqual from 'lodash/isEqual'
import { useEffect, useState } from 'react'
import {
    useUsid,
    useShopperContext,
    useShopperContextsMutation
} from '@salesforce/commerce-sdk-react'
import { isServer, isHydrated } from '@salesforce/retail-react-app/app/utils/utils'
import { useQueryClient } from '@tanstack/react-query'

// Hooks
import useMultiSite from '@salesforce/retail-react-app/app/hooks/use-multi-site'

// Constants
import { useShopperContextSearchParams } from '@salesforce/retail-react-app/app/hooks/use-shopper-context-search-params'

/*
 * This hook will set the shopper context when search params pertinant
 * to shopper context are present.
 */
export const useUpdateShopperContext = () => {
    const [location, setLocation] = useState({
        latitude: null,
        longitude: null
    })
    const { site } = useMultiSite()
    const { usid } = useUsid()
    const queryClient = useQueryClient()
    const createShopperContext = useShopperContextsMutation('createShopperContext')
    const updateShopperContext = useShopperContextsMutation('updateShopperContext')
    const { data: shopperContext, isLoading } = useShopperContext(
        { parameters: { usid, siteId: site.id } },
        { enabled: !isServer }
    )
    // Handle updating the shopper context based on URL search params
    const shopperContextFromSearchParams = useShopperContextSearchParams()

    const refetchDataOnClient = () => {
        queryClient.invalidateQueries()
    }

    const handleShopperContextUpdate = async (shopperContext, newShopperContext) => {
        const payload = {
            parameters: { usid, siteId: site.id },
            body: newShopperContext
        }
        if (!shopperContext) {
            await createShopperContext.mutateAsync(payload)
        } else {
            await updateShopperContext.mutateAsync(payload)
        }
    }
    // Get the latitude and longitude of the shopper's geolocation using the browser's navigator.geolocation API.
    const fetchLocation = () => {
        if (typeof navigator !== 'undefined' &&
            navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    setLocation({
                        latitude:
                            position.coords.latitude,
                        longitude:
                            position.coords.longitude
                    })
                },
                (err) => {
                    console.error(err.message)
                },
                {
                    enableHighAccuracy: true,
                    timeout: 10000,
                    maximumAge: 60000
                }
            )
        } else {
            console.error('Geolocation is not supported bythis browser.')
        }
    }
    fetchLocation()

    useEffect(() => {
        const newShopperContext = {
            ...shopperContextFromSearchParams,
            ...(location.latitude !== null &&
                location.longitude !== null && {
                geoLocation: {
                    latitude: location.latitude,
                    longitude: location.longitude
                }
            })
        }
        const shouldUpdateShopperContext =
            !isLoading &&
            Object.keys(newShopperContext).length > 0 &&
            !isEqual(shopperContext, newShopperContext)
        if (shouldUpdateShopperContext) {
            handleShopperContextUpdate(shopperContext,
                newShopperContext)
        } else if (shopperContext && isHydrated()) {
            refetchDataOnClient()
        }
    }, [
        isLoading,
        shopperContext,
        shopperContextFromSearchParams,
        location.longitude,
        location.latitude
    ])
}
