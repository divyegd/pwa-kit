import React, { useState, useEffect } from 'react'
import { useProductSearch } from
    '@salesforce/commerce-sdk-react'
import { HTTPNotFound, HTTPError } from
    '@salesforce/pwa-kit-react-sdk/ssr/universal/errors'
import Search from '../../components/search/ModifiedSearch'

const ProductSearch = () => {
    const [searchQuery, setSearchQuery] = useState('')
    const [error, setError] = useState(null)
    const [hasSearched, setHasSearched] = useState(false)
    const {
        isLoading,
        isFetched,
        isRefetching,
        data: productSearchResult,
        error: fetchError
    } = useProductSearch(
        {
            parameters: {
                q: searchQuery
            }
        },
        {
            keepPreviousData: true
        }
    )

    useEffect(() => {
        if (fetchError) {
            const errorStatus = fetchError?.response?.status
            switch (errorStatus) {
                case undefined:
                    setError(null)
                    break
                case 404:
                    setError(new HTTPNotFound('Product Search Not Found.'))
                break
                default:
                    setError(new HTTPError(`HTTP Error ${errorStatus} occurred.`))
            }
        }
    }, [fetchError])

    return (
        <div>
            <Search onSearch={(searchText) => {
                setSearchQuery(searchText)
                setHasSearched(true)
            }} />
            <br />
            <br />
            {error && <div style={{color: 'red'}}>{error.message}</div>}
            {!isLoading && !error && productSearchResult?.total === 0 && hasSearched && (
                <div style={{color: 'blue', textAlign: 'center'}}>
                    No results found for "{searchQuery}"
                </div>
            )}
            {!isLoading && !error &&
                productSearchResult?.hits?.map(
                    product => {
                        return (
                            <div key={product.id}>
                                <div><strong>Product
                                    Name:</strong>{product.productName}</div>
                                <div><strong>Product
                                    ID:</strong>{product.productId}</div>
                                <br />
                                <br />
                                <hr />
                            </div>
                        )
                    }
                )}
        </div>
    )
}

export default ProductSearch