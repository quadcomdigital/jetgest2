// src/lib/receipt-generator.ts
const ESC = '\x1B'
const GS = '\x1D'
export const COMMANDS = {
    INIT: ESC + '@',
    ALIGN_CENTER: ESC + 'a' + '\x01',
    ALIGN_LEFT: ESC + 'a' + '\x00',
    ALIGN_RIGHT: ESC + 'a' + '\x02',
    BOLD_ON: ESC + 'E' + '\x01',
    BOLD_OFF: ESC + 'E' + '\x00',
    DOUBLE_HEIGHT: ESC + '!' + '\x10',
    NORMAL: ESC + '!' + '\x00',
    CUT: GS + 'V' + '\x00',
    LINE: '--------------------------------\n',
    DOUBLE_LINE: '================================\n'
}

export function formatCurrency(amount: number) {
    return `€${amount.toFixed(2)}`
}

export function parseTemplate(template: string, order: any, items: any[], settings: any): string {
    let processed = template
        .replace(/\[\/?C\]/g, COMMANDS.ALIGN_CENTER)
        .replace(/\[\/?L\]/g, COMMANDS.ALIGN_LEFT)
        .replace(/\[\/?R\]/g, COMMANDS.ALIGN_RIGHT)
        .replace(/\[B\]/g, COMMANDS.BOLD_ON)
        .replace(/\[\/B\]/g, COMMANDS.BOLD_OFF)
        .replace(/\[SIZE=2\]/g, COMMANDS.DOUBLE_HEIGHT)
        .replace(/\[\/SIZE\]/g, COMMANDS.NORMAL)
        .replace(/\[LINE\]/g, COMMANDS.LINE)
        .replace(/\[CUT\]/g, COMMANDS.CUT)
        .replace(/\[LOGO\]/g, '')

    const now = new Date(order.createdAt)
    const dateStr = `${now.toLocaleDateString('it-IT')} ${now.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}`

    processed = processed
        .replace(/{{Date}}/g, dateStr)
        .replace(/{{Table}}/g, order.isTakeaway ? `ASPORTO (${order.customerName || '?'})` : `${order.tableNumber}`)
        .replace(/{{Total}}/g, formatCurrency(order.total))

    if (processed.includes('{{Items}}')) {
        let itemsBlock = ''
        itemsBlock += COMMANDS.ALIGN_LEFT

        for (const item of items) {
            const price = item.variationPrice ?? item.product?.price ?? 0
            const lineTotal = price * item.quantity

            itemsBlock += `${item.quantity}x ${item.product?.name || item.productName}`
            if (item.variationName) {
                itemsBlock += ` (${item.variationName})`
            }
            itemsBlock += '\n'

            itemsBlock += COMMANDS.ALIGN_RIGHT
            itemsBlock += formatCurrency(lineTotal) + '\n'
            itemsBlock += COMMANDS.ALIGN_LEFT

            if (settings.showItemNotes && item.notes) {
                itemsBlock += `   -> ${item.notes}\n`
            }
        }
        processed = processed.replace('{{Items}}', itemsBlock)
    }

    return COMMANDS.INIT + processed + '\n\n'
}

export function generateReceipt(order: any, settings: any, items?: any[]): string {
    const receiptItems = items || order.items
    const subtotal = receiptItems.reduce((acc: number, item: any) => {
        const price = item.variationPrice ?? item.product?.price ?? 0
        return acc + (price * item.quantity)
    }, 0)

    if (settings.receiptTemplate === 'custom' && settings.customReceiptTemplate) {
        return parseTemplate(settings.customReceiptTemplate, order, receiptItems, settings)
    }

    let receipt = COMMANDS.INIT
    receipt += COMMANDS.ALIGN_CENTER
    if (settings.logoUrl) receipt += '[LOGO]\n'
    receipt += COMMANDS.BOLD_ON
    receipt += COMMANDS.DOUBLE_HEIGHT
    receipt += `${settings.headerText || 'RISTORANTE'}\n`
    receipt += COMMANDS.NORMAL
    receipt += COMMANDS.BOLD_OFF
    receipt += COMMANDS.DOUBLE_LINE

    const now = new Date(order.createdAt)
    receipt += `Data: ${now.toLocaleDateString('it-IT')} ${now.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}\n`
    if (order.isTakeaway) {
        receipt += `Asporto: ${order.customerName || 'Cliente'}\n`
    } else {
        receipt += `Tavolo: ${order.tableNumber}\n`
    }
    receipt += COMMANDS.LINE

    receipt += COMMANDS.ALIGN_LEFT
    for (const item of receiptItems) {
        const price = item.variationPrice ?? item.product?.price ?? 0
        const lineTotal = price * item.quantity
        receipt += `${item.quantity}x ${item.product?.name || item.productName}`
        if (item.variationName) receipt += ` (${item.variationName})`
        receipt += '\n'
        receipt += COMMANDS.ALIGN_RIGHT
        receipt += `€${lineTotal.toFixed(2)}\n`
        receipt += COMMANDS.ALIGN_LEFT
        if (settings.showItemNotes && item.notes) {
            receipt += `   → ${item.notes}\n`
        }
    }

    receipt += COMMANDS.LINE
    if (settings.showSubtotals) {
        receipt += COMMANDS.ALIGN_RIGHT
        receipt += `Subtotale: €${subtotal.toFixed(2)}\n`
    }

    const finalTotal = items ? subtotal : (order.total || subtotal)
    receipt += COMMANDS.ALIGN_CENTER
    receipt += COMMANDS.BOLD_ON
    receipt += COMMANDS.DOUBLE_HEIGHT
    receipt += `TOTALE: €${finalTotal.toFixed(2)}\n`
    receipt += COMMANDS.NORMAL
    receipt += COMMANDS.BOLD_OFF

    if (order.paymentMethod) {
        receipt += `Pagato: ${order.paymentMethod}\n`
    }
    receipt += COMMANDS.LINE
    receipt += `${settings.footerText || 'Grazie!'}\n`
    receipt += '\n\n\n'
    receipt += COMMANDS.CUT

    return receipt
}

export function generateSplitReceipt(order: any, settings: any, selectedItems: any[], splitIndex: number, totalSplits: number): string {
    let receipt = COMMANDS.INIT
    receipt += COMMANDS.ALIGN_CENTER
    if (settings.logoUrl) receipt += '[LOGO]\n'
    receipt += COMMANDS.BOLD_ON
    receipt += 'PRECONTO PARZIALE\n'
    receipt += `(${splitIndex}/${totalSplits})\n`
    receipt += COMMANDS.BOLD_OFF
    receipt += COMMANDS.DOUBLE_LINE
    if (order.isTakeaway) {
        receipt += `Asporto: ${order.customerName || 'Cliente'}\n`
    } else {
        receipt += `Tavolo: ${order.tableNumber}\n`
    }
    receipt += COMMANDS.LINE
    receipt += COMMANDS.ALIGN_LEFT
    let subtotal = 0
    for (const item of selectedItems) {
        const price = item.variationPrice ?? item.product?.price ?? 0
        const lineTotal = price * item.quantity
        subtotal += lineTotal
        receipt += `${item.quantity}x ${item.product?.name || item.productName}\n`
        receipt += COMMANDS.ALIGN_RIGHT
        receipt += `€${lineTotal.toFixed(2)}\n`
        receipt += COMMANDS.ALIGN_LEFT
    }
    receipt += COMMANDS.LINE
    receipt += COMMANDS.ALIGN_CENTER
    receipt += COMMANDS.BOLD_ON
    receipt += `SUBTOTALE: €${subtotal.toFixed(2)}\n`
    receipt += COMMANDS.BOLD_OFF
    receipt += '\n\n\n'
    receipt += COMMANDS.CUT
    return receipt
}

export function generateKitchenTicket(areaName: string, order: any, items: any[]): string {
    let ticket = COMMANDS.INIT
    ticket += COMMANDS.ALIGN_CENTER
    ticket += COMMANDS.BOLD_ON
    ticket += COMMANDS.DOUBLE_HEIGHT
    ticket += `CUCINA - ${areaName}\n`
    ticket += COMMANDS.NORMAL
    ticket += COMMANDS.BOLD_OFF
    ticket += COMMANDS.DOUBLE_LINE

    ticket += COMMANDS.ALIGN_LEFT
    if (order.isTakeaway) {
        ticket += `ASPORTO: ${order.customerName || 'Cliente'}\n`
        if (order.pickupTime) {
            const pickup = new Date(order.pickupTime)
            ticket += `RITIRO: ${pickup.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}\n`
        }
    } else {
        ticket += `TAVOLO: ${order.tableNumber}\n`
    }
    const now = new Date()
    ticket += `Ora: ${now.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}\n`
    ticket += COMMANDS.LINE

    ticket += COMMANDS.DOUBLE_HEIGHT
    ticket += COMMANDS.BOLD_ON

    for (const item of items) {
        ticket += `${item.quantity}x ${item.product?.name || item.productName}`
        if (item.variationName) ticket += ` (${item.variationName})`
        ticket += '\n'

        if (item.notes) {
            ticket += COMMANDS.NORMAL
            ticket += COMMANDS.BOLD_OFF
            ticket += `  *** NOTE: ${item.notes} ***\n`
            ticket += COMMANDS.DOUBLE_HEIGHT
            ticket += COMMANDS.BOLD_ON
        }
    }

    ticket += COMMANDS.NORMAL
    ticket += COMMANDS.BOLD_OFF
    ticket += '\n\n\n'
    ticket += COMMANDS.CUT

    return ticket
}
